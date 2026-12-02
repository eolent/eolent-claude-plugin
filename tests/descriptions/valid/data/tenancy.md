# Tenancy

One organisation today.

## Tenants

- Shop: the only one.

## Tables

| Table | Scope | Path to tenant |
|---|---|---|
| `shop_customer` | tenant | `shop_customer` → the only tenant |
| `shop_order` | tenant | `shop_order` → `shop_customer` |
| `shop_orderline` | tenant | `shop_orderline` → `shop_order` → `shop_customer` |
| `django_session` | none | - |
