--
-- PostgreSQL database dump
--

\restrict aLgzHS1GbRyL9BvsyMLan9Eo0DPUVjgwqfrK4YQZJtpbx8ShJOIHSXX5jZHdr0S

-- Dumped from database version 18.3
-- Dumped by pg_dump version 18.3

-- Started on 2026-11-30 15:57:50

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 219 (class 1259 OID 33780)
-- Name: bookings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bookings (
    id text NOT NULL,
    code text NOT NULL,
    type text NOT NULL,
    item_id text NOT NULL,
    item_name text NOT NULL,
    route_id text,
    route_title text,
    booking_date text,
    start_time text,
    duration_hours numeric(5,2),
    check_in text,
    check_out text,
    guests integer NOT NULL,
    customer_name text NOT NULL,
    customer_phone text NOT NULL,
    comment text DEFAULT ''::text NOT NULL,
    addon_ids jsonb DEFAULT '[]'::jsonb NOT NULL,
    base_price integer NOT NULL,
    addons_price integer DEFAULT 0 NOT NULL,
    total_price integer NOT NULL,
    units_label text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'confirmed'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    cancelled_at timestamp with time zone,
    CONSTRAINT bookings_status_check CHECK ((status = ANY (ARRAY['confirmed'::text, 'cancelled'::text]))),
    CONSTRAINT bookings_type_check CHECK ((type = ANY (ARRAY['boat'::text, 'cabin'::text, 'leisure'::text])))
);


ALTER TABLE public.bookings OWNER TO postgres;

--
-- TOC entry 5015 (class 0 OID 33780)
-- Dependencies: 219
-- Data for Name: bookings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.bookings (id, code, type, item_id, item_name, route_id, route_title, booking_date, start_time, duration_hours, check_in, check_out, guests, customer_name, customer_phone, comment, addon_ids, base_price, addons_price, total_price, units_label, status, created_at, cancelled_at) FROM stdin;
bk-1795710095034	BRS-863923	boat	boat-enisey-700	Катер «Енисей-700»	route-sunset-ges	Закат у Дивногорских скал	2026-11-27	12:30	2.00	\N	\N	4	фsd	`11111111111111111111111111111	asd	["addon-sup-onboard"]	13000	1400	14400	2 ч. × 6 500 ₽	cancelled	2026-11-26 23:21:35.034+07	2026-11-30 14:33:57.725728+07
\.


--
-- TOC entry 4864 (class 2606 OID 33812)
-- Name: bookings bookings_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_code_key UNIQUE (code);


--
-- TOC entry 4866 (class 2606 OID 33810)
-- Name: bookings bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_pkey PRIMARY KEY (id);


--
-- TOC entry 4867 (class 1259 OID 33813)
-- Name: idx_bookings_type_item_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_bookings_type_item_status ON public.bookings USING btree (type, item_id, status);


-- Completed on 2026-11-30 15:57:50

--
-- PostgreSQL database dump complete
--

\unrestrict aLgzHS1GbRyL9BvsyMLan9Eo0DPUVjgwqfrK4YQZJtpbx8ShJOIHSXX5jZHdr0S

