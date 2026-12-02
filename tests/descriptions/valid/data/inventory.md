# Inventory

## Customers

### `shop_customer`

Primary key `id`, whole number, generated.

| Column | Type | Null | Default | Reference | Meaning |
|---|---|---|---|---|---|
| id | integer | no | sequence | | key |
| name | varchar(100) | no | | | the customer's name |

## Orders

### `shop_order`

| Column | Type | Null | Default | Reference | Meaning |
|---|---|---|---|---|---|
| id | integer | no | sequence | | key |
| customer_id | integer | no | | `shop_customer.id`, restrict | who ordered |
| total | numeric(12,2) | no | 0 | | total: yes |

### `shop_orderline`

| Column | Type | Null | Default | Reference | Meaning |
|---|---|---|---|---|---|
| id | integer | no | sequence | | key |
| order_id | integer | no | | `shop_order.id`, cascade | the order |
| quantity | integer | no | 1 | | total: yes |

## Tables no module takes

### `django_session`

Framework-internal.

## Database objects

### `order_total_trigger`

Keeps `shop_order.total` equal to the sum of its lines; reads `shop_orderline`, writes `shop_order`.

## Other programs

### Monthly report

Reads `shop_order`; writes nothing.
