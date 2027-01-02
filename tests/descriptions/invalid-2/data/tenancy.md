# Tenancy

One organisation today.

## Tenants

| Tenant | Identified by |
|---|---|
| Shop | the only one |

## Tables

| Table | Scope | Path to tenant |
|---|---|---|
| `shop_customer` | tenant | the only one |
| `shop_profile` | tenant | the only one |
| `shop_order` | tenant | `shop_order` → `shop_customer` |
| `shop_orderline` | tenant | the only one |
| `shop_comment` | tenant | the only one |
| `auth_user` | none | - |
| `app_content_type` | none | - |
