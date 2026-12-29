import type { Messages } from "./types"

/** Signing in, signing up and invitations. */
export const auth: Messages = {
  "Sign in": ["تسجيل الدخول", "Anmelden", "Iniciar sesión", "Se connecter"],
  "Try again": ["حاول مرة أخرى", "Erneut versuchen", "Reintentar", "Réessayer"],
  "Go to the dashboard": [
    "الانتقال إلى لوحة التحكم",
    "Zum Dashboard",
    "Ir al panel",
    "Aller au tableau de bord",
  ],
  "Full name": [
    "الاسم الكامل",
    "Vollständiger Name",
    "Nombre completo",
    "Nom complet",
  ],
  "At least 10 characters.": [
    "10 أحرف على الأقل.",
    "Mindestens 10 Zeichen.",
    "Al menos 10 caracteres.",
    "Au moins 10 caractères.",
  ],
  "Confirm password": [
    "تأكيد كلمة المرور",
    "Passwort bestätigen",
    "Confirmar contraseña",
    "Confirmer le mot de passe",
  ],
  "Create account": [
    "إنشاء حساب",
    "Konto erstellen",
    "Crear cuenta",
    "Créer un compte",
  ],
  "Send reset link": [
    "إرسال رابط إعادة التعيين",
    "Link zum Zurücksetzen senden",
    "Enviar enlace de restablecimiento",
    "Envoyer le lien de réinitialisation",
  ],
  "Save new password": [
    "حفظ كلمة المرور الجديدة",
    "Neues Passwort speichern",
    "Guardar nueva contraseña",
    "Enregistrer le nouveau mot de passe",
  ],
  "Sign-in is not connected yet, so you were not signed in.": [
    "تسجيل الدخول غير متصل بعد، لذا لم يتم تسجيل دخولك.",
    "Die Anmeldung ist noch nicht verbunden, daher wurdest du nicht angemeldet.",
    "El inicio de sesión aún no está conectado, así que no has iniciado sesión.",
    "La connexion n’est pas encore active, vous n’avez donc pas été connecté.",
  ],
  "Sign-up is not connected yet, so no account was created.": [
    "التسجيل غير متصل بعد، لذا لم يُنشأ أي حساب.",
    "Die Registrierung ist noch nicht verbunden, daher wurde kein Konto erstellt.",
    "El registro aún no está conectado, así que no se creó ninguna cuenta.",
    "L’inscription n’est pas encore active, aucun compte n’a été créé.",
  ],
  "Email is not connected yet, so no link was sent.": [
    "البريد غير متصل بعد، لذا لم يُرسل أي رابط.",
    "E-Mail ist noch nicht verbunden, daher wurde kein Link gesendet.",
    "El correo aún no está conectado, así que no se envió ningún enlace.",
    "L’e-mail n’est pas encore configuré, aucun lien n’a été envoyé.",
  ],
  "Password reset is not connected yet, so nothing changed.": [
    "إعادة تعيين كلمة المرور غير متصلة بعد، لذا لم يتغير شيء.",
    "Das Zurücksetzen ist noch nicht verbunden, daher hat sich nichts geändert.",
    "El restablecimiento aún no está conectado, así que nada cambió.",
    "La réinitialisation n’est pas encore active, rien n’a changé.",
  ],
  "This server cannot send email yet, so no link was sent. Contact your administrator.":
    [
      "لا يستطيع هذا الخادم إرسال البريد بعد، لذا لم يُرسل أي رابط. تواصل مع المسؤول.",
      "Dieser Server kann noch keine E-Mails senden, daher wurde kein Link gesendet. Wende dich an deinen Administrator.",
      "Este servidor aún no puede enviar correos, así que no se envió ningún enlace. Contacta con tu administrador.",
      "Ce serveur ne peut pas encore envoyer d’e-mails, aucun lien n’a été envoyé. Contactez votre administrateur.",
    ],
  "If an account uses that email, a reset link is on its way.": [
    "إذا كان هناك حساب بهذا البريد، فسيصلك رابط إعادة التعيين.",
    "Wenn ein Konto diese E-Mail verwendet, ist ein Link unterwegs.",
    "Si hay una cuenta con ese correo, el enlace está en camino.",
    "Si un compte utilise cet e-mail, un lien est en route.",
  ],
  "This reset link is not valid. Request a new one.": [
    "رابط إعادة التعيين غير صالح. اطلب رابطًا جديدًا.",
    "Dieser Link ist ungültig. Fordere einen neuen an.",
    "Este enlace no es válido. Solicita uno nuevo.",
    "Ce lien n’est pas valide. Demandez-en un nouveau.",
  ],
  "Password saved. You can sign in with it now.": [
    "تم حفظ كلمة المرور. يمكنك تسجيل الدخول بها الآن.",
    "Passwort gespeichert. Du kannst dich jetzt damit anmelden.",
    "Contraseña guardada. Ya puedes iniciar sesión con ella.",
    "Mot de passe enregistré. Vous pouvez vous connecter.",
  ],
  "Signed in.": [
    "تم تسجيل الدخول.",
    "Angemeldet.",
    "Sesión iniciada.",
    "Connecté.",
  ],
  "Check your email and follow the link to confirm your address.": [
    "تحقق من بريدك واتبع الرابط لتأكيد عنوانك.",
    "Prüfe deine E-Mails und bestätige deine Adresse über den Link.",
    "Revisa tu correo y sigue el enlace para confirmar tu dirección.",
    "Consultez vos e-mails et suivez le lien pour confirmer votre adresse.",
  ],
  "Account created.": [
    "تم إنشاء الحساب.",
    "Konto erstellt.",
    "Cuenta creada.",
    "Compte créé.",
  ],
  "The passwords do not match.": [
    "كلمتا المرور غير متطابقتين.",
    "Die Passwörter stimmen nicht überein.",
    "Las contraseñas no coinciden.",
    "Les mots de passe ne correspondent pas.",
  ],
  "Preview only: nothing you type here is sent or saved yet.": [
    "معاينة فقط: لا يُرسل أو يُحفظ أي شيء تكتبه هنا بعد.",
    "Nur Vorschau: Deine Eingaben werden noch nicht gesendet oder gespeichert.",
    "Solo vista previa: aún no se envía ni se guarda nada de lo que escribas.",
    "Aperçu uniquement : rien de ce que vous saisissez n’est encore envoyé ni enregistré.",
  ],
  "Resend verification email": [
    "إعادة إرسال بريد التأكيد",
    "Bestätigungs-E-Mail erneut senden",
    "Reenviar correo de verificación",
    "Renvoyer l'e-mail de confirmation",
  ],
  "Sending...": [
    "جارٍ الإرسال...",
    "Wird gesendet...",
    "Enviando...",
    "Envoi...",
  ],
  "Resend in {{seconds}}s": [
    "إعادة الإرسال بعد {{seconds}} ث",
    "Erneut senden in {{seconds}} s",
    "Reenviar en {{seconds}} s",
    "Renvoyer dans {{seconds}} s",
  ],
  "If that address still needs confirming, a new link is on its way.": [
    "إذا كان هذا العنوان ما زال بحاجة إلى التأكيد، فالرابط الجديد في طريقه إليك.",
    "Wenn diese Adresse noch bestätigt werden muss, ist ein neuer Link unterwegs.",
    "Si esa dirección aún necesita confirmación, un nuevo enlace va en camino.",
    "Si cette adresse doit encore être confirmée, un nouveau lien est en route.",
  ],
  "Enter your email above, then resend the confirmation link.": [
    "أدخل بريدك أعلاه، ثم أعد إرسال رابط التأكيد.",
    "Gib oben deine E-Mail ein und sende dann den Bestätigungslink erneut.",
    "Escribe tu correo arriba y luego reenvía el enlace de confirmación.",
    "Saisissez votre e-mail ci-dessus, puis renvoyez le lien de confirmation.",
  ],
  "Email confirmed. Sign in to continue.": [
    "تم تأكيد البريد الإلكتروني. سجل الدخول للمتابعة.",
    "E-Mail bestätigt. Melde dich an, um fortzufahren.",
    "Correo confirmado. Inicia sesión para continuar.",
    "E-mail confirmé. Connectez-vous pour continuer.",
  ],
  "Forgot password?": [
    "هل نسيت كلمة المرور؟",
    "Passwort vergessen?",
    "¿Olvidaste la contraseña?",
    "Mot de passe oublié ?",
  ],
  "Show password": [
    "إظهار كلمة المرور",
    "Passwort anzeigen",
    "Mostrar contraseña",
    "Afficher le mot de passe",
  ],
  "Invitations are not connected yet, so this preview has no real workspace or sender.":
    [
      "الدعوات غير متصلة بعد، لذا لا تحتوي هذه المعاينة على مساحة عمل أو مُرسِل حقيقيين.",
      "Einladungen sind noch nicht verbunden, daher hat diese Vorschau keinen echten Arbeitsbereich oder Absender.",
      "Las invitaciones aún no están conectadas, así que esta vista previa no tiene espacio de trabajo ni remitente reales.",
      "Les invitations ne sont pas encore actives : cet aperçu n’a ni espace de travail ni expéditeur réels.",
    ],
  "Nothing was joined in this preview.": [
    "لم يتم الانضمام إلى أي شيء في هذه المعاينة.",
    "In dieser Vorschau wurde nichts beigetreten.",
    "En esta vista previa no te uniste a nada.",
    "Vous n’avez rien rejoint dans cet aperçu.",
  ],
  "Accept invitation": [
    "قبول الدعوة",
    "Einladung annehmen",
    "Aceptar invitación",
    "Accepter l’invitation",
  ],
  "Nothing was declined in this preview.": [
    "لم يتم رفض أي شيء في هذه المعاينة.",
    "In dieser Vorschau wurde nichts abgelehnt.",
    "En esta vista previa no rechazaste nada.",
    "Rien n’a été refusé dans cet aperçu.",
  ],
  Decline: ["رفض", "Ablehnen", "Rechazar", "Refuser"],
  "Invitation declined.": [
    "تم رفض الدعوة.",
    "Einladung abgelehnt.",
    "Invitación rechazada.",
    "Invitation refusée.",
  ],
  "Sign in or create an account with the invited email to continue.": [
    "سجّل الدخول أو أنشئ حسابًا بالبريد المدعو للمتابعة.",
    "Melde dich mit der eingeladenen E-Mail an oder erstelle ein Konto, um fortzufahren.",
    "Inicia sesión o crea una cuenta con el correo invitado para continuar.",
    "Connectez-vous ou créez un compte avec l’e-mail invité pour continuer.",
  ],
  "or continue with": [
    "أو تابع باستخدام",
    "oder weiter mit",
    "o continúa con",
    "ou continuer avec",
  ],
  "{{provider}} sign-in is not set up yet. Use your email instead.": [
    "تسجيل الدخول عبر {{provider}} غير مُعدّ بعد. استخدم بريدك بدلًا من ذلك.",
    "Die Anmeldung mit {{provider}} ist noch nicht eingerichtet. Nutze deine E-Mail.",
    "El acceso con {{provider}} aún no está configurado. Usa tu correo.",
    "La connexion avec {{provider}} n’est pas encore configurée. Utilisez votre e-mail.",
  ],
  "{{inviter}} invited {{email}} to": [
    "دعا {{inviter}} ‏{{email}} إلى",
    "{{inviter}} hat {{email}} eingeladen zu",
    "{{inviter}} invitó a {{email}} a",
    "{{inviter}} a invité {{email}} à",
  ],
  "Continue with {{name}}": [
    "المتابعة باستخدام {{name}}",
    "Weiter mit {{name}}",
    "Continuar con {{name}}",
    "Continuer avec {{name}}",
  ],
  "This invitation link is not valid. Check the link or ask for a new invitation.":
    [
      "رابط الدعوة غير صالح. تحقق من الرابط أو اطلب دعوة جديدة.",
      "Dieser Einladungslink ist ungültig. Prüfe den Link oder bitte um eine neue Einladung.",
      "Este enlace de invitación no es válido. Revísalo o pide una invitación nueva.",
      "Ce lien d’invitation n’est pas valide. Vérifiez-le ou demandez une nouvelle invitation.",
    ],
  "This invitation was sent to a different email address. Sign in with the invited email to accept it.":
    [
      "أُرسلت هذه الدعوة إلى بريد إلكتروني آخر. سجّل الدخول بالبريد المدعو لقبولها.",
      "Diese Einladung ging an eine andere E-Mail-Adresse. Melde dich mit der eingeladenen Adresse an, um sie anzunehmen.",
      "Esta invitación se envió a otro correo. Inicia sesión con el correo invitado para aceptarla.",
      "Cette invitation a été envoyée à une autre adresse. Connectez-vous avec l’adresse invitée pour l’accepter.",
    ],
  "Confirm your email address first. Sign in again to get a new confirmation link.":
    [
      "أكّد بريدك الإلكتروني أولًا. سجّل الدخول مرة أخرى للحصول على رابط تأكيد جديد.",
      "Bestätige zuerst deine E-Mail-Adresse. Melde dich erneut an, um einen neuen Bestätigungslink zu erhalten.",
      "Confirma primero tu correo. Inicia sesión de nuevo para recibir un enlace de confirmación.",
      "Confirmez d’abord votre adresse e-mail. Reconnectez-vous pour recevoir un nouveau lien de confirmation.",
    ],
  "This invitation has expired. Ask the person who invited you to send a new one.":
    [
      "انتهت صلاحية هذه الدعوة. اطلب ممن دعاك إرسال دعوة جديدة.",
      "Diese Einladung ist abgelaufen. Bitte die einladende Person um eine neue.",
      "Esta invitación ha caducado. Pide a quien te invitó que envíe otra.",
      "Cette invitation a expiré. Demandez à la personne qui vous a invité d’en envoyer une nouvelle.",
    ],
  "This invitation was withdrawn. Ask a workspace admin for a new one.": [
    "سُحبت هذه الدعوة. اطلب دعوة جديدة من مسؤول مساحة العمل.",
    "Diese Einladung wurde zurückgezogen. Bitte einen Admin des Arbeitsbereichs um eine neue.",
    "Esta invitación se retiró. Pide una nueva a un administrador del espacio de trabajo.",
    "Cette invitation a été retirée. Demandez-en une nouvelle à un administrateur de l’espace de travail.",
  ],
  "This invitation has already been used. Ask a workspace admin for a new one.":
    [
      "استُخدمت هذه الدعوة من قبل. اطلب دعوة جديدة من مسؤول مساحة العمل.",
      "Diese Einladung wurde bereits verwendet. Bitte einen Admin des Arbeitsbereichs um eine neue.",
      "Esta invitación ya se usó. Pide una nueva a un administrador del espacio de trabajo.",
      "Cette invitation a déjà été utilisée. Demandez-en une nouvelle à un administrateur de l’espace de travail.",
    ],
  "This invitation can no longer be used. Ask a workspace admin for a new one.":
    [
      "لم يعد بالإمكان استخدام هذه الدعوة. اطلب دعوة جديدة من مسؤول مساحة العمل.",
      "Diese Einladung kann nicht mehr verwendet werden. Bitte einen Admin des Arbeitsbereichs um eine neue.",
      "Esta invitación ya no se puede usar. Pide una nueva a un administrador del espacio de trabajo.",
      "Cette invitation n’est plus utilisable. Demandez-en une nouvelle à un administrateur de l’espace de travail.",
    ],
  "You are already a member. Opening the workspace…": [
    "أنت عضو بالفعل. جارٍ فتح مساحة العمل…",
    "Du bist bereits Mitglied. Arbeitsbereich wird geöffnet…",
    "Ya eres miembro. Abriendo el espacio de trabajo…",
    "Vous êtes déjà membre. Ouverture de l’espace de travail…",
  ],
  "Invitation accepted. Opening the workspace…": [
    "تم قبول الدعوة. جارٍ فتح مساحة العمل…",
    "Einladung angenommen. Arbeitsbereich wird geöffnet…",
    "Invitación aceptada. Abriendo el espacio de trabajo…",
    "Invitation acceptée. Ouverture de l’espace de travail…",
  ],
}
