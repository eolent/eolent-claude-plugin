# Checks

Measured: a made-up fixture database, 2026-01-01.

| Id | Kind | Table | Columns | By | Only | Target | Expected |
|---|---|---|---|---|---|---|---|
| ORDERS | count | `shop_order` | - | - | - | Orders.Order | 2 |
| ORDER-TOTAL | sum | `shop_order` | total | month(placed_at) | - | Order.total | 9500.41 |
| ORDER-TAX | sum | `shop_order` | tax_state+tax_city | - | - | Order.tax | - |
| TAX-BASE | sum | `shop_order` | tax_base | - | - | - | - |
| QUANTITY | sum | `shop_orderline` | quantity | order_id | order_id = 1 | OrderLine.quantity | 5 |

- TAX-BASE: the new application does not keep the tax base.
