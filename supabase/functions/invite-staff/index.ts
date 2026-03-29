import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type Body = {
  email: string
  full_name: string
  role: string
  password: string
  organization_id?: string | null
  /** Required when role is production (matches orders.production_unit_id). */
  production_unit_id?: string | null
  /** Optional label on users.franchise_id for franchisee. */
  franchise_id?: string | null
}

const ALLOWED_ROLES = ['warehouse', 'production', 'franchisee', 'manager'] as const

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ ok: false, message: 'Missing authorization' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const token = authHeader.replace(/^Bearer\s+/i, '')
    const {
      data: { user: jwtUser },
      error: jwtErr,
    } = await admin.auth.getUser(token)
    if (jwtErr || !jwtUser) {
      return new Response(JSON.stringify({ ok: false, message: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const { data: inviter, error: invErr } = await admin
      .from('users')
      .select('id, role, organization_id')
      .eq('id', jwtUser.id)
      .single()

    if (invErr || !inviter) {
      return new Response(JSON.stringify({ ok: false, message: 'Inviter profile not found' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (inviter.role !== 'manager' && inviter.role !== 'owner') {
      return new Response(JSON.stringify({ ok: false, message: 'Forbidden' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body = (await req.json()) as Body
    if (!body.email || !body.full_name || !body.password || !body.role) {
      return new Response(JSON.stringify({ ok: false, message: 'Missing fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (!ALLOWED_ROLES.includes(body.role as (typeof ALLOWED_ROLES)[number])) {
      return new Response(JSON.stringify({ ok: false, message: 'Invalid role' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (body.role === 'production') {
      const uid = typeof body.production_unit_id === 'string' ? body.production_unit_id.trim() : ''
      if (!uid) {
        return new Response(JSON.stringify({ ok: false, message: 'production_unit_id required for production role' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
    }

    const orgId: string | null =
      inviter.role === 'owner'
        ? (body.organization_id ?? inviter.organization_id)
        : inviter.organization_id

    if (!orgId) {
      return new Response(JSON.stringify({ ok: false, message: 'organization_id required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: { full_name: body.full_name },
    })

    if (createErr || !created.user) {
      return new Response(
        JSON.stringify({ ok: false, message: createErr?.message ?? 'createUser failed' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const productionUnitId =
      body.role === 'production' && typeof body.production_unit_id === 'string'
        ? body.production_unit_id.trim()
        : null
    const franchiseId =
      body.role === 'franchisee' && typeof body.franchise_id === 'string' && body.franchise_id.trim() !== ''
        ? body.franchise_id.trim()
        : null

    const { error: insErr } = await admin.from('users').insert({
      id: created.user.id,
      email: body.email,
      full_name: body.full_name,
      role: body.role,
      organization_id: orgId,
      invited_by: inviter.id,
      phone: null,
      franchise_id: franchiseId,
      production_unit_id: productionUnitId,
    })

    if (insErr) {
      await admin.auth.admin.deleteUser(created.user.id)
      return new Response(JSON.stringify({ ok: false, message: insErr.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ ok: true, user_id: created.user.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Server error'
    return new Response(JSON.stringify({ ok: false, message: msg }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
