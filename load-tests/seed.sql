-- Test data for the load tests: 20,000 specialists with listings, 5,000 clients, 100,000 messages.
-- Every seeded user has the password secret-123. Runs once: a second run changes nothing.
DO $$
DECLARE
    hash constant text := '$argon2id$v=19$m=65536,t=3,p=4$7kQcnexvp6sVF9fZ+T2ODw$84JutUL29CbBl0Ll3qMd4pU8sLe09xo5HNdmQKl7pRM';
BEGIN
    IF EXISTS (SELECT 1 FROM users WHERE phone = '+31600000001') THEN
        RAISE NOTICE 'Already seeded';
        RETURN;
    END IF;

    -- Specialists: +31600000001 ... +31600020000
    INSERT INTO users (first_name, last_name, phone, password_hash)
    SELECT 'Specialist' || i, 'Load', '+316' || lpad(i::text, 8, '0'), hash
    FROM generate_series(1, 20000) i;

    -- Clients: +31700000001 ... +31700005000
    INSERT INTO users (first_name, last_name, phone, password_hash)
    SELECT 'Client' || i, 'Load', '+317' || lpad(i::text, 8, '0'), hash
    FROM generate_series(1, 5000) i;

    -- One listing per specialist, spread over every category and city.
    INSERT INTO listings (specialist_id, category, city, recommendation_count)
    SELECT u.id,
           (SELECT slug FROM categories ORDER BY slug OFFSET (u.n % (SELECT count(*) FROM categories)) LIMIT 1),
           (SELECT slug FROM cities ORDER BY slug OFFSET ((u.n / 7) % (SELECT count(*) FROM cities)) LIMIT 1),
           (random() * 200)::int
    FROM (SELECT id, row_number() OVER (ORDER BY phone) AS n FROM users WHERE phone LIKE '+316%') u;

    INSERT INTO services (listing_id, name, price_cents)
    SELECT l.id, 'Service ' || s, (1000 + random() * 20000)::int
    FROM listings l, generate_series(1, 3) s;

    -- Each client wrote to 10 specialists, and each specialist answered.
    CREATE TEMP TABLE pairs ON COMMIT DROP AS
    SELECT c.id AS client_id,
           (SELECT id FROM users WHERE phone = '+316' || lpad((1 + (c.n * 7919 + k * 104729) % 20000)::text, 8, '0')) AS specialist_id
    FROM (SELECT id, row_number() OVER (ORDER BY phone) AS n FROM users WHERE phone LIKE '+317%') c,
         generate_series(1, 10) k;

    INSERT INTO messages (client_id, sender_id, recipient_id, text, sent_at)
    SELECT gen_random_uuid(), client_id, specialist_id, 'Hello, are you free this week?', now() - interval '2 days'
    FROM pairs
    UNION ALL
    SELECT gen_random_uuid(), specialist_id, client_id, 'Yes, on Thursday.', now() - interval '1 day'
    FROM pairs;
END $$;

ANALYZE;
