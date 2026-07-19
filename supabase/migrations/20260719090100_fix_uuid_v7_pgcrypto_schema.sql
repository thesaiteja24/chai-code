create or replace function public.uuid_v7()
returns uuid
language plpgsql
volatile
as $$
declare
  v_time_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_bytes bytea := extensions.gen_random_bytes(16);
  v_hex text;
begin
  v_bytes := set_byte(v_bytes, 0, ((v_time_ms >> 40) & 255)::int);
  v_bytes := set_byte(v_bytes, 1, ((v_time_ms >> 32) & 255)::int);
  v_bytes := set_byte(v_bytes, 2, ((v_time_ms >> 24) & 255)::int);
  v_bytes := set_byte(v_bytes, 3, ((v_time_ms >> 16) & 255)::int);
  v_bytes := set_byte(v_bytes, 4, ((v_time_ms >> 8) & 255)::int);
  v_bytes := set_byte(v_bytes, 5, (v_time_ms & 255)::int);
  v_bytes := set_byte(v_bytes, 6, (112 | (get_byte(v_bytes, 6) & 15))::int);
  v_bytes := set_byte(v_bytes, 8, (128 | (get_byte(v_bytes, 8) & 63))::int);

  v_hex := encode(v_bytes, 'hex');

  return (
    substr(v_hex, 1, 8) || '-' ||
    substr(v_hex, 9, 4) || '-' ||
    substr(v_hex, 13, 4) || '-' ||
    substr(v_hex, 17, 4) || '-' ||
    substr(v_hex, 21, 12)
  )::uuid;
end;
$$;
