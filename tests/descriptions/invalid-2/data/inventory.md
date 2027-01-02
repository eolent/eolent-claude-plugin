# Inventory

## Customers

### `shop_customer`

Primary key `id`, whole number, generated.

| Column | Type | Null | Reference | Data | Meaning |
|---|---|---|---|---|---|
| id | integer | no | | plain | key |
| name | varchar(100) | no | | personal | the customer's name |
| email | varchar(254) | yes | | personal | contact |
| login_token | varchar(64) | no | | secret | sign-in token |
| referrer_id | integer | yes | `shop_customer.id`, set null | plain | who recommended the shop |

### `shop_profile`

| Column | Type | Null | Reference | Data | Meaning |
|---|---|---|---|---|---|
| customer_id | integer | no | `shop_customer.id`, cascade | plain | key |
| phone | varchar(30) | yes | | personal | contact |

## Orders

### `shop_order`

| Column | Type | Null | Reference | Data | Meaning |
|---|---|---|---|---|---|
| id | integer | no | | plain | key |
| customer_id | integer | no | `shop_customer.id`, restrict | plain | who ordered |
| created_by_id | integer | yes | `auth_user.id`, set null | plain | the user who entered it |
| total | numeric(12,2) | no | | plain | **total: yes** |
| tax_state | numeric(12,2) | no | | plain | total: yes |
| tax_city | numeric(12,2) | no | | plain | total: yes |
| tax_base | numeric(12,2) | yes | | plain | total: yes; not carried |
| placed_at | timestamp | no | | plain | when it was placed |

### `shop_orderline`

| Column | Type | Null | Reference | Data | Meaning |
|---|---|---|---|---|---|
| id | integer | no | | plain | key |
| order_id | integer | no | `shop_order.id`, cascade | plain | the order |
| quantity | integer | no | | plain | total: yes |

### `shop_comment`

| Column | Type | Null | Reference | Data | Meaning |
|---|---|---|---|---|---|
| id | integer | no | | plain | key |
| content_type_id | integer | no | `app_content_type.id` | plain | what kind of record |
| object_id | integer | no | | plain | which record |
| text | text | no | | personal | free text, may name people |

## Tables no module takes

### `auth_user`

Framework-internal: users move to the identity provider.

| Column | Type | Null | Reference | Data | Meaning |
|---|---|---|---|---|---|
| id | integer | no | | plain | key |
| password | varchar(128) | no | | secret | password hash |

### `app_content_type`

Framework-internal.

| Column | Type | Null | Reference | Data | Meaning |
|---|---|---|---|---|---|
| id | integer | no | | plain | key |
| model | varchar(100) | no | | plain | model name |

## Generic references

| Table | Type column | Id column | Targets |
|---|---|---|---|
| `shop_comment` | content_type_id | object_id | 7 → `shop_order`, 9 → `auth_user`, 8 → `shop_customer` |

## Database objects

### `order_total_trigger`

Keeps `shop_order.total` equal to the sum of its lines; reads `shop_orderline`, writes `shop_order`.

## Other programs

### Monthly report

Reads `shop_order`; writes nothing.
