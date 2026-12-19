
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const respond = (data: object, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  if (req.method !== "POST") {
    return respond({ error: "Méthode non autorisée." }, 405);
  }

  try {
    const { email, department, marketing_consent } = await req.json();

    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return respond({ error: "Adresse e-mail invalide." }, 400);
    }

    if (
      typeof department !== "string" ||
      department.trim().length > 100
    ) {
      return respond({ error: "Département invalide." }, 400);
    }

    if (typeof marketing_consent !== "boolean") {
      return respond({ error: "Consentement manquant." }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { error } = await supabase
      .from("waitlist_signups")
      .insert({
        email: email.trim().toLowerCase(),
        department: department.trim(),
        marketing_consent,
        consent_at: marketing_consent ? new Date().toISOString() : null,
      });

    if (error?.code === "23505") {
      return respond({ error: "Cette adresse est déjà inscrite." }, 409);
    }

    if (error) {
      console.error(error);
      return respond({ error: "Impossible de terminer l'inscription." }, 500);
    }

    return respond({ success: true, message: "Inscription enregistrée !" });
  } catch (error) {
    console.error(error);
    return respond({ error: "Requête invalide." }, 400);
  }
});
