# Checks

Measured:

| Id | Kind | Table | Columns | By | Only | Target | Expected |
|---|---|---|---|---|---|---|---|
| ORDERS | count | `shop_order` | total | - | - | Orders.Order | 2 |
| ORDER-TOTAL | sum | `shop_order` | total | week(placed_at) | - | Order.sum | 9500,41 |
| ORDER-TAX | sum | `shop_order` | tax_state | - | - | Order.tax | - |
| TAX-BASE | sum | `shop_order` | tax_base | - | - | - | - |
| QUANTITY | sum | `shop_orderline` | quantity | order_id | total > 1 | Line.quantity | 5 |

TAX-BASE: the new application does not keep the tax base.
