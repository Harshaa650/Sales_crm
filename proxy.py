from flask import Flask, request, Response, jsonify
import requests
import os

app = Flask(__name__)

CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-SF-Instance-URL, X-Zoho-DC',
}

# Handle preflight for ALL routes
@app.before_request
def handle_preflight():
    if request.method == 'OPTIONS':
        return Response(status=200, headers=CORS_HEADERS)

# ── HubSpot Proxy ─────────────────────────────────────────────────────────────
@app.route('/hubspot/<path:path>', methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])
def proxy_hubspot(path):
    url = f'https://api.hubapi.com/{path}'
    fwd_headers = {
        'Authorization': request.headers.get('Authorization', ''),
        'Content-Type':  request.headers.get('Content-Type', 'application/json'),
    }
    resp = requests.request(
        method=request.method,
        url=url,
        headers=fwd_headers,
        data=request.get_data(),
        params=request.args,
        allow_redirects=True,
    )
    response = Response(
        response=resp.content,
        status=resp.status_code,
        content_type=resp.headers.get('Content-Type', 'application/json'),
    )
    for k, v in CORS_HEADERS.items():
        response.headers[k] = v
    return response

# ── Salesforce Token Exchange ─────────────────────────────────────────────────
@app.route('/salesforce-auth', methods=['POST'])
def salesforce_auth():
    """Exchange Salesforce username/password credentials for an access token."""
    body = request.get_json(force=True)
    login_url = body.get('loginUrl', 'https://login.salesforce.com')
    payload = {
        'grant_type':    'password',
        'client_id':     body.get('clientId', ''),
        'client_secret': body.get('clientSecret', ''),
        'username':      body.get('username', ''),
        'password':      body.get('password', ''),
    }
    resp = requests.post(f'{login_url}/services/oauth2/token', data=payload)
    response = Response(
        response=resp.content,
        status=resp.status_code,
        content_type='application/json',
    )
    for k, v in CORS_HEADERS.items():
        response.headers[k] = v
    return response

# ── Salesforce REST API Proxy ─────────────────────────────────────────────────
@app.route('/salesforce/<path:path>', methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])
def proxy_salesforce(path):
    """Proxy Salesforce REST API calls. Requires X-SF-Instance-URL header."""
    instance_url = request.headers.get('X-SF-Instance-URL', '')
    if not instance_url:
        return jsonify({'error': 'Missing X-SF-Instance-URL header'}), 400

    url = f'{instance_url}/{path}'
    fwd_headers = {
        'Authorization': request.headers.get('Authorization', ''),
        'Content-Type':  request.headers.get('Content-Type', 'application/json'),
    }
    resp = requests.request(
        method=request.method,
        url=url,
        headers=fwd_headers,
        data=request.get_data(),
        params=request.args,
        allow_redirects=True,
    )
    response = Response(
        response=resp.content,
        status=resp.status_code,
        content_type=resp.headers.get('Content-Type', 'application/json'),
    )
    for k, v in CORS_HEADERS.items():
        response.headers[k] = v
    return response

# ── Zoho Code Exchange (one-time auth) ───────────────────────────────────────
@app.route('/zoho-auth-code', methods=['POST'])
def zoho_auth_code():
    """Exchange a Zoho Self-Client authorization code for an access token."""
    body = request.get_json(force=True)
    dc = body.get('dc', 'com')
    payload = {
        'grant_type':    'authorization_code',
        'client_id':     body.get('clientId', ''),
        'client_secret': body.get('clientSecret', ''),
        'code':          body.get('code', ''),
        'redirect_uri':  'http://localhost',
    }
    resp = requests.post(
        f'https://accounts.zoho.{dc}/oauth/v2/token',
        data=payload,
    )
    response = Response(
        response=resp.content,
        status=resp.status_code,
        content_type='application/json',
    )
    for k, v in CORS_HEADERS.items():
        response.headers[k] = v
    return response

# ── Zoho Token Refresh ────────────────────────────────────────────────────────
@app.route('/zoho-auth', methods=['POST'])
def zoho_auth():
    """Exchange a Zoho refresh token for a fresh access token."""
    body = request.get_json(force=True)
    dc = body.get('dc', 'com')
    payload = {
        'grant_type':    'refresh_token',
        'client_id':     body.get('clientId', ''),
        'client_secret': body.get('clientSecret', ''),
        'refresh_token': body.get('refreshToken', ''),
    }
    resp = requests.post(
        f'https://accounts.zoho.{dc}/oauth/v2/token',
        data=payload,
    )
    response = Response(
        response=resp.content,
        status=resp.status_code,
        content_type='application/json',
    )
    for k, v in CORS_HEADERS.items():
        response.headers[k] = v
    return response

# ── Zoho CRM Proxy ────────────────────────────────────────────────────────────
@app.route('/zoho/<path:path>', methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])
def proxy_zoho(path):
    """Proxy Zoho CRM API calls. Uses X-Zoho-DC header to pick data center."""
    dc = request.headers.get('X-Zoho-DC', 'com')
    url = f'https://www.zohoapis.{dc}/crm/v3/{path}'
    fwd_headers = {
        'Authorization': request.headers.get('Authorization', ''),
        'Content-Type':  request.headers.get('Content-Type', 'application/json'),
    }
    resp = requests.request(
        method=request.method,
        url=url,
        headers=fwd_headers,
        data=request.get_data(),
        params=request.args,
        allow_redirects=True,
    )
    response = Response(
        response=resp.content,
        status=resp.status_code,
        content_type=resp.headers.get('Content-Type', 'application/json'),
    )
    for k, v in CORS_HEADERS.items():
        response.headers[k] = v
    return response


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 3000))
    print(f'\n  SalesIQ Proxy running at http://localhost:{port}\n')
    app.run(port=port, debug=True)
