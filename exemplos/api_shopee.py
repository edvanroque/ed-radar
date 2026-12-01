"""
Trecho do coletor do Ed Radar: chamada à API de afiliados da Shopee (GraphQL).

A API exige uma assinatura SHA256 de (app_id + timestamp + corpo + segredo).
As chaves vêm de variáveis de ambiente e nunca ficam no código.

Erros tratados:
- 10030 (limite de requisições): espera cada vez mais (2, 4, 8... até 30 s).
- 10000 (falha aleatória da API, responde em menos de 1 s): tenta de novo após 1,5 s.
"""
import hashlib
import json
import os
import time

import requests

ENDPOINT = "https://open-api.affiliate.shopee.com.br/graphql"
APP_ID = os.environ["SHOPEE_APP_ID"]
APP_SECRET = os.environ["SHOPEE_APP_SECRET"]

QUERY = """
query ($keyword: String, $sortType: Int, $page: Int, $limit: Int) {
  productOfferV2(keyword: $keyword, sortType: $sortType, page: $page, limit: $limit) {
    nodes { itemId shopId productName price sales ratingStar commissionRate imageUrl offerLink }
    pageInfo { page hasNextPage }
  }
}
"""


def call_api(variables, retries=12):
    payload = json.dumps({"query": QUERY, "variables": variables}, separators=(",", ":"))
    for attempt in range(retries):
        ts = str(int(time.time()))
        signature = hashlib.sha256(f"{APP_ID}{ts}{payload}{APP_SECRET}".encode()).hexdigest()
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"SHA256 Credential={APP_ID}, Timestamp={ts}, Signature={signature}",
        }
        r = requests.post(ENDPOINT, data=payload, headers=headers, timeout=30)
        data = r.json() if r.content else {}
        errors = data.get("errors")
        if errors:
            code = str((errors[0].get("extensions") or {}).get("code", ""))
            if code == "10030":  # limite de requisições
                time.sleep(min(2 ** (attempt + 1), 30))
                continue
            if code == "10000":  # falha aleatória da API
                time.sleep(1.5)
                continue
            raise RuntimeError(f"Erro da API: {errors}")
        r.raise_for_status()
        return data["data"]["productOfferV2"]
    raise RuntimeError("A API falhou após várias tentativas.")


if __name__ == "__main__":
    # sortType 2 = mais vendidos
    resultado = call_api({"keyword": "air fryer", "sortType": 2, "page": 1, "limit": 10})
    for p in resultado["nodes"]:
        print(p["productName"][:50], "|", p["price"], "|", p["sales"], "vendas")
