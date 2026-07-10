import os
import requests

class _Images:
    def __init__(self, client):
        self._client = client

    def generate(self, **body):
        return self._client.post('/images/generations', body)

    def edit(self, **body):
        return self._client.post('/images/edits', body)

    def upscale(self, **body):
        return self._client.post('/images/upscale', body)

class PopiPlugAI:
    def __init__(self, api_key=None, base_url='https://api.popiplug.com/api/v1'):
        self.api_key = api_key or os.environ.get('POPIPLUG_API_KEY')
        if not self.api_key:
            raise ValueError('PopiPlugAI api_key is required')
        self.base_url = base_url.rstrip('/')
        self.images = _Images(self)

    def request(self, method, path, json=None):
        response = requests.request(method, f'{self.base_url}{path}', json=json or {}, headers={
            'Authorization': f'Bearer {self.api_key}',
            'Content-Type': 'application/json'
        })
        data = response.json() if response.content else {}
        if response.status_code >= 400:
            raise RuntimeError(data.get('error', {}).get('message', 'PopiPlug API error'))
        return data

    def post(self, path, body):
        return self.request('POST', path, json=body)
