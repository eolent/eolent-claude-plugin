# Tenancy

One organisation today.

## Tenants

- Shop: the only one.

## Tables

| Table | Scope | Path to tenant |
|---|---|---|
| `shop_customer` | tenant | `shop_customer` → the only tenant |
| `shop_order` | tenant | - |
| `shop_orderline` | tenant | `shop_orderline` → `shop_order` → `shop_customer` |
| `shop_comment` | tenant | `shop_comment` → `shop_customer` |
| `auth_user` | none | - |
| `app_content_type` | global | - |
