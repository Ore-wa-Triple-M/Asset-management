
//const { createClient } = supabase;
//const _supabaseUrl = 'https://qsohrxhppslilpogftcy.supabase.co';
//const _supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFzb2hyeGhwcHNsaWxwb2dmdGN5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg2Njg5MTcsImV4cCI6MjA5NDI0NDkxN30.kZ5ZuNF4UxSbkftDQAqO_qPcQE4RxSNs-dQWgePR9Bs';

//const supabaseClient = createClient(_supabaseUrl, _supabaseKey);
// Export it so app.js can use it
//window.supabase = supabaseClient;


// ============================================================
//  supabase.js — initialises the Supabase client
//
//  FIX: The original file did:
//       const { createClient } = supabase;
//  This destructures from the CDN global BEFORE it is ready,
//  crashing silently and meaning window.supabase was never set.
//  The CDN exposes the library as window.supabase *the object*,
//  so createClient lives at window.supabase.createClient.
// ============================================================

const _supabaseUrl = 'https://qsohrxhppslilpogftcy.supabase.co';
const _supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFzb2hyeGhwcHNsaWxwb2dmdGN5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg2Njg5MTcsImV4cCI6MjA5NDI0NDkxN30.kZ5ZuNF4UxSbkftDQAqO_qPcQE4RxSNs-dQWgePR9Bs';

// The Supabase CDN exposes the library as window.supabase
// createClient lives inside it — reference it correctly:
const supabaseClient = window.supabase.createClient(_supabaseUrl, _supabaseKey);

// Overwrite window.supabase with the actual CLIENT
// so every other script can call supabase.from(...) directly
window.supabase = supabaseClient;