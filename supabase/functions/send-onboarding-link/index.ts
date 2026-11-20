// @ts-nocheck
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { CustomSmtpClient } from "../shared/smtp.ts";
import { getTenantConfig } from "../shared/tenant.ts";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
}

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const { fullName, email, password, onboardingUrl, role, userId, type, tenant = 'ireland' } = await req.json();

        if (!email || !fullName) {
            throw new Error("Missing recipient details");
        }

        const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
        const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
        const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

        const config = await getTenantConfig(supabase, tenant);
        const smtpHostname = config.smtp_hostname;
        const smtpPort = config.smtp_port;
        const smtpUsername = config.smtp_username;
        const smtpPassword = config.smtp_password;
        const websiteUrl = (config.website_url || 'https://theberman.eu').replace(/\/$/, '');
        const logoUrl = config.logo_url;
        const smtpFrom = config.smtp_from || `${config.display_name} <${smtpUsername}>`;

        if (!smtpHostname || !smtpUsername || !smtpPassword) {
            throw new Error(`SMTP credentials missing for tenant ${tenant}`);
        }

        const client = new CustomSmtpClient(config.domain)
        await client.connect(smtpHostname, smtpPort)
        await client.authenticate(smtpUsername, smtpPassword)

        const isBusiness = role === 'business';
        const isApproval = type === 'approved';
        const isSpanish = tenant === 'spain';
        const isEngland = tenant === 'england';
        const isPortuguese = tenant === 'portugal';
        const isFrench = tenant === 'france';

        let subject: string;
        let html: string;

        if (isBusiness && isApproval) {
            // ─── APPROVAL EMAIL: sent after admin approves the business ───
            subject = isSpanish ? `¡Estás Aprobado! – ${config.display_name}` : isPortuguese ? `Está Aprovado! – ${config.display_name}` : isFrench ? `Vous êtes Approuvé ! – ${config.display_name}` : `You're Approved! – ${config.display_name}`;
            const loginUrl = `${websiteUrl}/login`;

            if (isFrench) {
                html = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background-color: #ffffff;">
                    <h2 style="color: #2e7d32; margin-top: 0; text-align: center; font-size: 24px;">Vous êtes Approuvé ! 🎉</h2>
                    <p style="font-size: 16px; color: #333;">Bonjour <strong>${fullName}</strong>,</p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Excellentes nouvelles ! Votre inscription a été examinée et <strong>approuvée</strong>.
                        Votre entreprise est maintenant publiée dans notre catalogue.
                    </p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Vous pouvez maintenant vous connecter à votre Portail Entreprise pour modifier votre profil de catalogue,
                        mettre à jour vos photos et gérer votre fiche à tout moment.
                    </p>

                    <div style="text-align: center; margin: 40px 0;">
                        <a href="${loginUrl}" target="_blank" style="display:inline-block;background-color:#2e7d32;color:#ffffff;padding:16px 35px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                            Se Connecter
                        </a>
                    </div>

                    <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; border: 1px solid #eee; margin-bottom: 30px;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #333; text-transform: uppercase; letter-spacing: 0.5px;">Vos Données de Connexion</h3>
                        <p style="margin: 10px 0; font-size: 14px; color: #555;"><strong>E-mail :</strong> ${email}</p>
                        ${password ? `<p style="margin: 10px 0; font-size: 14px; color: #555;"><strong>Mot de passe :</strong> <code style="background:#eee; padding:2px 4px; border-radius:3px;">${password}</code></p>` : ''}
                        <p style="margin: 15px 0 0 0; font-size: 12px; color: #777; line-height: 1.4;">
                            <em>Vous pouvez changer votre mot de passe à tout moment depuis votre tableau de bord.</em>
                        </p>
                    </div>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
                        &copy; ${new Date().getFullYear()} ${config.display_name}.<br>
                        Soutenant des objectifs d'énergie durable grâce à des certifications professionnelles.
                    </p>
                </div>
                `;
            } else if (isPortuguese) {
                html = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background-color: #ffffff;">
                    <h2 style="color: #2e7d32; margin-top: 0; text-align: center; font-size: 24px;">Está Aprovado! 🎉</h2>
                    <p style="font-size: 16px; color: #333;">Olá <strong>${fullName}</strong>,</p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Boas notícias! O seu registo foi revisto e <strong>aprovado</strong>.
                        A sua empresa está agora publicada no nosso Catálogo de Certificados Energéticos.
                    </p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Agora pode iniciar sessão no seu Portal de Empresa para editar o perfil do catálogo,
                        atualizar as suas fotografias e gerir o seu anúncio a qualquer momento.
                    </p>

                    <div style="text-align: center; margin: 40px 0;">
                        <a href="${loginUrl}" target="_blank" style="display:inline-block;background-color:#2e7d32;color:#ffffff;padding:16px 35px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                            Iniciar Sessão
                        </a>
                    </div>

                    <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; border: 1px solid #eee; margin-bottom: 30px;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #333; text-transform: uppercase; letter-spacing: 0.5px;">Os seus Dados de Acesso</h3>
                        <p style="margin: 10px 0; font-size: 14px; color: #555;"><strong>Email:</strong> ${email}</p>
                        ${password ? `<p style="margin: 10px 0; font-size: 14px; color: #555;"><strong>Palavra-passe:</strong> <code style="background:#eee; padding:2px 4px; border-radius:3px;">${password}</code></p>` : ''}
                        <p style="margin: 15px 0 0 0; font-size: 12px; color: #777; line-height: 1.4;">
                            <em>Pode alterar a sua palavra-passe em qualquer momento a partir do painel.</em>
                        </p>
                    </div>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
                        &copy; ${new Date().getFullYear()} ${config.display_name}.<br>
                        Apoiando objetivos de energia sustentável através de certificações profissionais.
                    </p>
                </div>
                `;
            } else if (isSpanish) {
                html = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background-color: #ffffff;">
                    <h2 style="color: #2e7d32; margin-top: 0; text-align: center; font-size: 24px;">¡Estás Aprobado! 🎉</h2>
                    <p style="font-size: 16px; color: #333;">Hola <strong>${fullName}</strong>,</p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        ¡Buenas noticias! Tu registro ha sido revisado y <strong>aprobado</strong>.
                        Tu empresa ahora está publicada en nuestro Catálogo de Certificados Energéticos.
                    </p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Ahora puedes iniciar sesión en tu Portal de Negocios para editar tu perfil de catálogo,
                        actualizar tus fotos y gestionar tu listado en cualquier momento.
                    </p>

                    <div style="text-align: center; margin: 40px 0;">
                        <a href="${loginUrl}" target="_blank" style="display:inline-block;background-color:#2e7d32;color:#ffffff;padding:16px 35px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                            Iniciar Sesión
                        </a>
                    </div>

                    <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; border: 1px solid #eee; margin-bottom: 30px;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #333; text-transform: uppercase; letter-spacing: 0.5px;">Tus Datos de Acceso</h3>
                        <p style="margin: 10px 0; font-size: 14px; color: #555;"><strong>Email:</strong> ${email}</p>
                        ${password ? `<p style="margin: 10px 0; font-size: 14px; color: #555;"><strong>Contraseña:</strong> <code style="background:#eee; padding:2px 4px; border-radius:3px;">${password}</code></p>` : ''}
                        <p style="margin: 15px 0 0 0; font-size: 12px; color: #777; line-height: 1.4;">
                            <em>Puedes cambiar tu contraseña en cualquier momento desde tu panel.</em>
                        </p>
                    </div>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
                        &copy; ${new Date().getFullYear()} ${config.display_name}.<br>
                        Apoyando objetivos de energía sostenible a través de certificaciones profesionales.
                    </p>
                </div>
                `;
            } else {
                html = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background-color: #ffffff;">
                    <div style="text-align: center; margin-bottom: 25px;">
                        <img src="${logoUrl}" alt="${config.display_name}" style="height: 40px; filter: grayscale(1) brightness(0.2);">
                    </div>
                    <h2 style="color: #2e7d32; margin-top: 0; text-align: center; font-size: 24px;">You're Approved! 🎉</h2>
                    <p style="font-size: 16px; color: #333;">Hello <strong>${fullName}</strong>,</p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Great news! Your registration has been reviewed and <strong>approved</strong>.
                        Your business is now published in our catalogue.
                    </p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        You can now log in to your Business Portal to edit your catalogue profile,
                        update your photos, and manage your listing at any time.
                    </p>

                    <div style="text-align: center; margin: 40px 0;">
                        <a href="${loginUrl}" target="_blank" style="display:inline-block;background-color:#2e7d32;color:#ffffff;padding:16px 35px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                            Login to Your Dashboard
                        </a>
                    </div>

                    <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; border: 1px solid #eee; margin-bottom: 30px;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #333; text-transform: uppercase; letter-spacing: 0.5px;">Your Login Details</h3>
                        <p style="margin: 10px 0; font-size: 14px; color: #555;"><strong>Login Email:</strong> ${email}</p>
                        ${password ? `<p style="margin: 10px 0; font-size: 14px; color: #555;"><strong>Password:</strong> <code style="background:#eee; padding:2px 4px; border-radius:3px;">${password}</code></p>` : ''}
                        <p style="margin: 15px 0 0 0; font-size: 12px; color: #777; line-height: 1.4;">
                            <em>You can change your password at any time from your dashboard.</em>
                        </p>
                    </div>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
                        &copy; ${new Date().getFullYear()} ${config.display_name}.<br>
                        Supporting sustainable energy goals through professional assessments.
                    </p>
                </div>
                `;
            }
        } else if (isBusiness) {
            // ─── WELCOME EMAIL: sent when admin manually signs up a business ───
            subject = isSpanish ? `Bienvenido a ${config.display_name} – Completa Tu Registro` : isPortuguese ? `Bem-vindo à ${config.display_name} – Complete o Seu Registo` : isFrench ? `Bienvenue sur ${config.display_name} – Complétez votre Inscription` : `Welcome to ${config.display_name} – Complete Your Registration`;

            // Use the magic link if provided, otherwise fallback to business-onboarding page
            const actionUrl = onboardingUrl || `${websiteUrl}/business-onboarding`;
            const loginUrl = `${websiteUrl}/login`;

            if (isFrench) {
                html = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background-color: #ffffff;">
                    <h2 style="color: #2e7d32; margin-top: 0; text-align: center; font-size: 24px;">Bienvenue sur ${config.display_name}</h2>
                    <p style="font-size: 16px; color: #333;">Bonjour <strong>${fullName}</strong>,</p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Bienvenue sur ${config.display_name}. Cliquez sur le lien ci-dessous pour remplir le formulaire d'inscription
                        et être publié dans notre catalogue.
                        Nous espérons construire une relation solide avec vous.
                    </p>

                    <div style="text-align: center; margin: 40px 0;">
                        <a href="${actionUrl}" target="_blank" style="display:inline-block;background-color:#2e7d32;color:#ffffff;padding:16px 35px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                            Compléter le Formulaire d'Inscription
                        </a>
                    </div>

                    <div style="background-color: #f1f8e9; padding: 22px; border-radius: 8px; border: 1px solid #c5e1a5; margin: 30px 0;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #2e7d32; text-transform: uppercase; letter-spacing: 0.5px;">Vos Données de Connexion</h3>
                        <p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>E-mail :</strong> ${email}</p>
                        ${password ? `<p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Mot de passe :</strong> <code style="background:#fff; padding:4px 8px; border-radius:4px; border:1px solid #ddd; font-size:15px;">${password}</code></p>` : ''}
                        <p style="margin: 15px 0 0 0; font-size: 13px; color: #555; line-height: 1.5;">
                            <strong>Important :</strong> Utilisez ces identifiants pour vous connecter sur <a href="${loginUrl}" style="color: #2e7d32;">${loginUrl}</a>
                        </p>
                    </div>

                    <p style="color: #888; font-size: 13px; text-align: center;">
                        Lien Direct vers le Formulaire :<br>
                        <a href="${actionUrl}" style="color: #2e7d32; text-decoration: none; font-size: 11px; word-break: break-all;">${actionUrl}</a>
                    </p>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
                        &copy; ${new Date().getFullYear()} ${config.display_name}.<br>
                        Soutenant des objectifs d'énergie durable grâce à des certifications professionnelles.
                    </p>
                </div>
                `;
            } else if (isPortuguese) {
                html = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background-color: #ffffff;">
                    <h2 style="color: #2e7d32; margin-top: 0; text-align: center; font-size: 24px;">Bem-vindo à ${config.display_name}</h2>
                    <p style="font-size: 16px; color: #333;">Olá <strong>${fullName}</strong>,</p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Bem-vindo à ${config.display_name}. Clique no link abaixo para preencher o formulário de registo e ser publicado no nosso catálogo.
                        Esperamos construir uma relação sólida consigo.
                    </p>

                    <div style="text-align: center; margin: 40px 0;">
                        <a href="${actionUrl}" target="_blank" style="display:inline-block;background-color:#2e7d32;color:#ffffff;padding:16px 35px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                            Completar Formulário de Registo
                        </a>
                    </div>

                    <div style="background-color: #f1f8e9; padding: 22px; border-radius: 8px; border: 1px solid #c5e1a5; margin: 30px 0;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #2e7d32; text-transform: uppercase; letter-spacing: 0.5px;">Os seus Dados de Acesso</h3>
                        <p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Email:</strong> ${email}</p>
                        ${password ? `<p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Palavra-passe:</strong> <code style="background:#fff; padding:4px 8px; border-radius:4px; border:1px solid #ddd; font-size:15px;">${password}</code></p>` : ''}
                        <p style="margin: 15px 0 0 0; font-size: 13px; color: #555; line-height: 1.5;">
                            <strong>Importante:</strong> Utilize estes dados para iniciar sessão em <a href="${loginUrl}" style="color: #2e7d32;">${loginUrl}</a>
                        </p>
                    </div>

                    <p style="color: #888; font-size: 13px; text-align: center;">
                        Link Direto para o Formulário:<br>
                        <a href="${actionUrl}" style="color: #2e7d32; text-decoration: none; font-size: 11px; word-break: break-all;">${actionUrl}</a>
                    </p>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
                        &copy; ${new Date().getFullYear()} ${config.display_name}.<br>
                        Apoiando objetivos de energia sustentável através de certificações profissionais.
                    </p>
                </div>
                `;
            } else if (isSpanish) {
                html = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background-color: #ffffff;">
                    <h2 style="color: #2e7d32; margin-top: 0; text-align: center; font-size: 24px;">Bienvenido a ${config.display_name}</h2>
                    <p style="font-size: 16px; color: #333;">Hola <strong>${fullName}</strong>,</p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Bienvenido a ${config.display_name}. Haz clic en el enlace de abajo para completar el formulario de registro
                        y ser publicado en nuestro catálogo.
                        Esperamos construir una relación sólida contigo.
                    </p>

                    <div style="text-align: center; margin: 40px 0;">
                        <a href="${actionUrl}" target="_blank" style="display:inline-block;background-color:#2e7d32;color:#ffffff;padding:16px 35px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                            Completar Formulario de Registro
                        </a>
                    </div>

                    <div style="background-color: #f1f8e9; padding: 22px; border-radius: 8px; border: 1px solid #c5e1a5; margin: 30px 0;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #2e7d32; text-transform: uppercase; letter-spacing: 0.5px;">Tus Datos de Acceso</h3>
                        <p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Email:</strong> ${email}</p>
                        ${password ? `<p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Contraseña:</strong> <code style="background:#fff; padding:4px 8px; border-radius:4px; border:1px solid #ddd; font-size:15px;">${password}</code></p>` : ''}
                        <p style="margin: 15px 0 0 0; font-size: 13px; color: #555; line-height: 1.5;">
                            <strong>Importante:</strong> Usa estos datos para iniciar sesión en <a href="${loginUrl}" style="color: #2e7d32;">${loginUrl}</a>
                        </p>
                    </div>

                    <p style="color: #888; font-size: 13px; text-align: center;">
                        Enlace Directo al Formulario:<br>
                        <a href="${actionUrl}" style="color: #2e7d32; text-decoration: none; font-size: 11px; word-break: break-all;">${actionUrl}</a>
                    </p>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
                        &copy; ${new Date().getFullYear()} ${config.display_name}.<br>
                        Apoyando objetivos de energía sostenible a través de certificaciones profesionales.
                    </p>
                </div>
                `;
            } else {
                html = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background-color: #ffffff;">
                    <div style="text-align: center; margin-bottom: 25px;">
                        <img src="${logoUrl}" alt="${config.display_name}" style="height: 40px; filter: grayscale(1) brightness(0.2);">
                    </div>
                    <h2 style="color: #2e7d32; margin-top: 0; text-align: center; font-size: 24px;">Welcome to ${config.display_name}</h2>
                    <p style="font-size: 16px; color: #333;">Hello <strong>${fullName}</strong>,</p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Welcome to ${config.display_name}. Click the link below to finish the registration form and be published in our catalogue.
                        We look forward to building a strong relationship with you.
                    </p>

                    <div style="text-align: center; margin: 40px 0;">
                        <a href="${actionUrl}" target="_blank" style="display:inline-block;background-color:#2e7d32;color:#ffffff;padding:16px 35px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                            Complete Registration Form
                        </a>
                    </div>

                    <div style="background-color: #f1f8e9; padding: 22px; border-radius: 8px; border: 1px solid #c5e1a5; margin: 30px 0;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #2e7d32; text-transform: uppercase; letter-spacing: 0.5px;">Your Login Details</h3>
                        <p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Email:</strong> ${email}</p>
                        ${password ? `<p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Password:</strong> <code style="background:#fff; padding:4px 8px; border-radius:4px; border:1px solid #ddd; font-size:15px;">${password}</code></p>` : ''}
                        <p style="margin: 15px 0 0 0; font-size: 13px; color: #555; line-height: 1.5;">
                            <strong>Important:</strong> Use these credentials to log in at <a href="${loginUrl}" style="color: #2e7d32;">${loginUrl}</a>
                        </p>
                    </div>

                    <p style="color: #888; font-size: 13px; text-align: center;">
                        Direct Form Link:<br>
                        <a href="${actionUrl}" style="color: #2e7d32; text-decoration: none; font-size: 11px; word-break: break-all;">${actionUrl}</a>
                    </p>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
                        &copy; ${new Date().getFullYear()} ${config.display_name}.<br>
                        Supporting sustainable energy goals through professional assessments.
                    </p>
                </div>
                `;
            }
        } else {
            // ─── ASSESSOR EMAIL: credentials-first onboarding (FREE, no payment mentions) ───
            const roleName = isSpanish ? 'Certificador Energético' : (isPortuguese ? 'Perito Certificador' : (isEngland ? 'Domestic Energy Assessor' : (isFrench ? 'Diagnostiqueur DPE' : 'BER Assessor')));
            const loginUrl = `${websiteUrl}/login`;

            subject = isSpanish ? `Bienvenido a ${config.display_name} – Tus Datos de Acceso` : isPortuguese ? `Bem-vindo à ${config.display_name} – Os seus Dados de Acesso` : isFrench ? `Bienvenue sur ${config.display_name} – Vos Identifiants de Connexion` : `Welcome to ${config.display_name} – Your ${roleName} Login Details`;

            if (isFrench) {
                html = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background-color: #ffffff;">
                    <h2 style="color: #2e7d32; margin-top: 0; text-align: center; font-size: 24px;">Bienvenue sur ${config.display_name}</h2>
                    <p style="font-size: 16px; color: #333;">Bonjour <strong>${fullName}</strong>,</p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Votre compte en tant que <strong>${roleName}</strong> a été créé avec succès.
                        Nous sommes ravis de vous accueillir dans notre réseau de professionnels de l'énergie.
                    </p>

                    <div style="background-color: #f1f8e9; padding: 22px; border-radius: 8px; border: 1px solid #c5e1a5; margin: 30px 0;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #2e7d32; text-transform: uppercase; letter-spacing: 0.5px;">Vos Données de Connexion</h3>
                        <p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>E-mail :</strong> ${email}</p>
                        ${password ? `<p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Mot de passe Temporaire :</strong> <code style="background:#fff; padding:4px 8px; border-radius:4px; border:1px solid #ddd; font-size:15px;">${password}</code></p>` : ''}
                        <p style="margin: 15px 0 0 0; font-size: 13px; color: #b71c1c; line-height: 1.5;">
                            <strong>⚠ Important :</strong> Veuillez changer ce mot de passe après votre première connexion depuis les paramètres de votre tableau de bord, ou utilisez « Mot de passe oublié » sur la page de connexion à tout moment.
                        </p>
                    </div>

                    <div style="text-align: center; margin: 35px 0;">
                        <a href="${loginUrl}" target="_blank" style="display:inline-block;background-color:#2e7d32;color:#ffffff;padding:16px 35px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                            Se Connecter
                        </a>
                    </div>

                    <p style="color: #888; font-size: 13px; text-align: center;">
                        URL de Connexion :<br>
                        <a href="${loginUrl}" style="color: #2e7d32; text-decoration: none; font-size: 12px; word-break: break-all;">${loginUrl}</a>
                    </p>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
                        &copy; ${new Date().getFullYear()} ${config.display_name}.<br>
                        Soutenant des objectifs d'énergie durable grâce à des certifications professionnelles.
                    </p>
                </div>
                `;
            } else if (isPortuguese) {
                subject = `Conheça a ${config.display_name}`;
                const contactEmail = config.smtp_username || `hello@${config.domain}`;
                html = `
                <!DOCTYPE html>
                <html lang="pt-PT">
                <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Conheça a ${config.display_name}</title></head>
                <body style="margin:0;padding:0;background-color:#F1F4F2;">
                <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#F1F4F2;">
                    Registo e utilização gratuitos. Sem mensalidades nem comissões.
                </div>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F1F4F2;">
                  <tr>
                    <td align="center" style="padding:40px 16px;">
                      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background-color:#FFFFFF;border-radius:10px;overflow:hidden;border:1px solid #E1E7E3;">
                        <tr>
                          <td bgcolor="#0F3D24" style="background-color:#0F3D24;padding:32px 40px 36px 48px;">
                            <p style="margin:0 0 28px 0;font-size:13px;line-height:18px;font-weight:bold;color:#8DC63F;letter-spacing:1.5px;text-transform:uppercase;font-family:Arial,Helvetica,sans-serif;">${config.display_name}</p>
                            <h1 style="margin:0;font-size:32px;line-height:38px;font-weight:bold;color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;">Conheça a ${config.display_name}</h1>
                            <p style="margin:14px 0 0 0;font-size:16px;line-height:25px;color:#CFE6D6;font-family:Arial,Helvetica,sans-serif;">Uma plataforma que aproxima proprietários de imóveis e Peritos Qualificados em certificação energética.</p>
                          </td>
                        </tr>
                        <tr><td style="font-size:0;line-height:0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="6" style="height:6px;background-color:#00843D;font-size:0;line-height:0;">&nbsp;</td><td height="6" style="height:6px;background-color:#1BA548;font-size:0;line-height:0;">&nbsp;</td><td height="6" style="height:6px;background-color:#8DC63F;font-size:0;line-height:0;">&nbsp;</td><td height="6" style="height:6px;background-color:#E3D200;font-size:0;line-height:0;">&nbsp;</td><td height="6" style="height:6px;background-color:#FDB913;font-size:0;line-height:0;">&nbsp;</td><td height="6" style="height:6px;background-color:#F37021;font-size:0;line-height:0;">&nbsp;</td><td height="6" style="height:6px;background-color:#ED1C24;font-size:0;line-height:0;">&nbsp;</td></tr></table></td></tr>
                        <tr>
                          <td style="padding:24px 48px 0 48px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:26px;color:#3D4A44;">
                            <p style="margin:0 0 12px 0;">Olá ${fullName},</p>
                            <p style="margin:0;">A sua conta como <strong style="color:#1A2420;">${roleName}</strong> foi criada com sucesso. <strong style="color:#1A2420;">Para si, é totalmente gratuito.</strong></p>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding:28px 48px 0 48px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                              <tr>
                                <td width="33%" align="center" style="padding:20px 8px 22px 8px;background-color:#F4F8F5;border-top:5px solid #00843D;border-radius:4px 4px 10px 10px;font-family:Arial,Helvetica,sans-serif;">
                                  <p style="margin:0;font-size:36px;line-height:40px;font-weight:bold;color:#14532D;">0&nbsp;€</p>
                                  <p style="margin:6px 0 0 0;font-size:13px;line-height:18px;color:#3D4A44;">registo</p>
                                </td>
                                <td width="12" style="font-size:0;line-height:0;">&nbsp;</td>
                                <td width="33%" align="center" style="padding:20px 8px 22px 8px;background-color:#F4F8F5;border-top:5px solid #1BA548;border-radius:4px 4px 10px 10px;font-family:Arial,Helvetica,sans-serif;">
                                  <p style="margin:0;font-size:36px;line-height:40px;font-weight:bold;color:#14532D;">0&nbsp;€</p>
                                  <p style="margin:6px 0 0 0;font-size:13px;line-height:18px;color:#3D4A44;">mensalidade</p>
                                </td>
                                <td width="12" style="font-size:0;line-height:0;">&nbsp;</td>
                                <td width="33%" align="center" style="padding:20px 8px 22px 8px;background-color:#F4F8F5;border-top:5px solid #8DC63F;border-radius:4px 4px 10px 10px;font-family:Arial,Helvetica,sans-serif;">
                                  <p style="margin:0;font-size:36px;line-height:40px;font-weight:bold;color:#14532D;">0&nbsp;%</p>
                                  <p style="margin:6px 0 0 0;font-size:13px;line-height:18px;color:#3D4A44;">comissão</p>
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding:24px 48px 0 48px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F1F8E9;border-radius:10px;border:1px solid #C5E1A5;">
                              <tr>
                                <td style="padding:22px;font-family:Arial,Helvetica,sans-serif;">
                                  <p style="margin:0 0 12px 0;font-size:14px;color:#2E7D32;text-transform:uppercase;letter-spacing:0.5px;font-weight:bold;">Os seus Dados de Acesso</p>
                                  <p style="margin:8px 0;font-size:15px;color:#333;"><strong>Email:</strong> ${email}</p>
                                  ${password ? `<p style="margin:8px 0;font-size:15px;color:#333;"><strong>Palavra-passe Temporária:</strong> <code style="background:#fff;padding:4px 8px;border-radius:4px;border:1px solid #ddd;font-size:15px;">${password}</code></p>` : ''}
                                  <p style="margin:12px 0 0 0;font-size:13px;color:#B71C1C;line-height:1.5;">
                                    <strong>⚠ Importante:</strong> Por favor altere esta palavra-passe após o primeiro início de sessão nas definições do seu painel, ou utilize "Esqueci-me da palavra-passe" na página de início de sessão a qualquer momento.
                                  </p>
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                        <tr>
                          <td align="center" style="padding:32px 48px 0 48px;">
                            <a href="${loginUrl}" target="_blank" style="display:inline-block;background-color:#1F6B3A;color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:20px;font-weight:bold;text-decoration:none;padding:16px 40px;border-radius:7px;">Iniciar Sessão</a>
                          </td>
                        </tr>
                        <tr>
                          <td align="center" style="padding:14px 48px 0 48px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:21px;color:#6B7772;">
                            Sem compromisso. Se não tiver interesse, pode <a href="mailto:${contactEmail}?subject=Remover%20os%20meus%20dados" style="color:#6B7772;text-decoration:underline;">remover os seus dados</a>.
                          </td>
                        </tr>
                        <tr>
                          <td style="padding:32px 48px 0 48px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #E1E7E3;">
                              <tr>
                                <td style="padding:20px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:21px;color:#5E6B66;">
                                  <strong style="color:#1A2420;">Como é financiada a plataforma?</strong> O proprietário paga uma taxa de serviço de 20&nbsp;€ quando aceita um orçamento. Os Peritos Qualificados não pagam nada.
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding:28px 48px 40px 48px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:#3D4A44;">
                            Com os melhores cumprimentos,<br><strong style="color:#1A2420;">Equipa ${config.display_name}</strong>
                          </td>
                        </tr>
                      </table>
                      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">
                        <tr>
                          <td align="center" style="padding:22px 48px 0 48px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#8A9590;">
                            Obtivemos os seus contactos profissionais através do registo submetido na nossa plataforma. <a href="${websiteUrl}/privacy" style="color:#5E6B66;text-decoration:underline;">Privacidade</a> · <a href="mailto:${contactEmail}" style="color:#5E6B66;text-decoration:underline;">${contactEmail}</a><br>
                            ${config.display_name} · Portugal · <a href="mailto:${contactEmail}?subject=Remover%20os%20meus%20dados" style="color:#5E6B66;text-decoration:underline;">Cancelar subscrição</a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
                </body>
                </html>
                `;
            } else if (isSpanish) {
                html = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background-color: #ffffff;">
                    <h2 style="color: #2e7d32; margin-top: 0; text-align: center; font-size: 24px;">Bienvenido a ${config.display_name}</h2>
                    <p style="font-size: 16px; color: #333;">Hola <strong>${fullName}</strong>,</p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Tu cuenta como <strong>${roleName}</strong> ha sido creada exitosamente.
                        Estamos encantados de tenerte en nuestra red de profesionales de energía.
                    </p>

                    <div style="background-color: #f1f8e9; padding: 22px; border-radius: 8px; border: 1px solid #c5e1a5; margin: 30px 0;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #2e7d32; text-transform: uppercase; letter-spacing: 0.5px;">Tus Datos de Acceso</h3>
                        <p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Email:</strong> ${email}</p>
                        ${password ? `<p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Contraseña Temporal:</strong> <code style="background:#fff; padding:4px 8px; border-radius:4px; border:1px solid #ddd; font-size:15px;">${password}</code></p>` : ''}
                        <p style="margin: 15px 0 0 0; font-size: 13px; color: #b71c1c; line-height: 1.5;">
                            <strong>⚠ Importante:</strong> Por favor cambia esta contraseña después de tu primer inicio de sesión desde la configuración de tu panel, o usa "Olvidé mi contraseña" en la página de inicio de sesión en cualquier momento.
                        </p>
                    </div>

                    <div style="text-align: center; margin: 35px 0;">
                        <a href="${loginUrl}" target="_blank" style="display:inline-block;background-color:#2e7d32;color:#ffffff;padding:16px 35px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                            Iniciar Sesión
                        </a>
                    </div>

                    <p style="color: #888; font-size: 13px; text-align: center;">
                        URL de Inicio de Sesión:<br>
                        <a href="${loginUrl}" style="color: #2e7d32; text-decoration: none; font-size: 12px; word-break: break-all;">${loginUrl}</a>
                    </p>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
                        &copy; ${new Date().getFullYear()} ${config.display_name}.<br>
                        Apoyando objetivos de energía sostenible a través de certificaciones profesionales.
                    </p>
                </div>
                `;
            } else {
                html = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background-color: #ffffff;">
                    <div style="text-align: center; margin-bottom: 25px;">
                        <img src="${logoUrl}" alt="${config.display_name}" style="height: 40px; filter: grayscale(1) brightness(0.2);">
                    </div>
                    <h2 style="color: #2e7d32; margin-top: 0; text-align: center; font-size: 24px;">Welcome to ${config.display_name}</h2>
                    <p style="font-size: 16px; color: #333;">Hello <strong>${fullName}</strong>,</p>
                    <p style="font-size: 15px; color: #555; line-height: 1.6;">
                        Your account as a <strong>${roleName}</strong> has been successfully created.
                        We are excited to have you join our network of energy professionals.
                    </p>

                    <div style="background-color: #f1f8e9; padding: 22px; border-radius: 8px; border: 1px solid #c5e1a5; margin: 30px 0;">
                        <h3 style="margin-top: 0; font-size: 14px; color: #2e7d32; text-transform: uppercase; letter-spacing: 0.5px;">Your Login Details</h3>
                        <p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Email:</strong> ${email}</p>
                        ${password ? `<p style="margin: 10px 0; font-size: 15px; color: #333;"><strong>Temporary Password:</strong> <code style="background:#fff; padding:4px 8px; border-radius:4px; border:1px solid #ddd; font-size:15px;">${password}</code></p>` : ''}
                        <p style="margin: 15px 0 0 0; font-size: 13px; color: #b71c1c; line-height: 1.5;">
                            <strong>⚠ Important:</strong> Please change this password after your first login from your dashboard settings, or use "Forgot Password" on the login page anytime.
                        </p>
                    </div>

                    <div style="text-align: center; margin: 35px 0;">
                        <a href="${loginUrl}" target="_blank" style="display:inline-block;background-color:#2e7d32;color:#ffffff;padding:16px 35px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                            Login to Your Dashboard
                        </a>
                    </div>

                    <p style="color: #888; font-size: 13px; text-align: center;">
                        Login URL:<br>
                        <a href="${loginUrl}" style="color: #2e7d32; text-decoration: none; font-size: 12px; word-break: break-all;">${loginUrl}</a>
                    </p>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
                        &copy; ${new Date().getFullYear()} ${config.display_name}.<br>
                        Supporting sustainable energy goals through professional assessments.
                    </p>
                </div>
                `;
            }
        }

        await client.send(smtpFrom, email, subject, html)
        await client.close()

        return new Response(
            JSON.stringify({ success: true, message: 'Email sent' }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
    } catch (err: any) {
        console.error("[send-onboarding-link] ERROR", err.message);
        return new Response(
            JSON.stringify({ success: false, error: err?.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
    }
})
