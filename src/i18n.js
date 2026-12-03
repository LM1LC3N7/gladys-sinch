// -----------------------------------------------------------------------------
// Texts shown to the user (status, buttons, scene errors), English and
// French. None of them ever holds the API token, the service plan ID, a whole
// phone number or what Sinch answered word for word (only its documented
// error code, e.g. blocked_account, a fixed word of its documentation).
// -----------------------------------------------------------------------------

const two = (n) => String(n).padStart(2, '0');

/** "14:05 UTC": the module serves every country, so the status names UTC. */
export function utcTime(t) {
  const d = new Date(t);
  return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC`;
}

export const T = {
  status: {
    no_plan: {
      en: 'Type the Sinch service plan ID in the configuration.',
      fr: "Saisissez l'identifiant de service plan Sinch dans la configuration.",
    },
    bad_plan: {
      en: 'The service plan ID must be 8 to 64 letters or digits: copy it again from the Sinch dashboard (SMS, APIs).',
      fr: "L'identifiant de service plan doit faire 8 à 64 lettres ou chiffres : copiez-le à nouveau depuis le tableau de bord Sinch (SMS, APIs).",
    },
    no_token: {
      en: 'Type the Sinch API token in the configuration.',
      fr: "Saisissez le jeton d'API Sinch dans la configuration.",
    },
    bad_token: {
      en: 'The API token holds characters a Sinch token never has (spaces, accents): copy it again.',
      fr: "Le jeton d'API contient des caractères qu'un jeton Sinch n'a jamais (espaces, accents) : copiez-le à nouveau.",
    },
    bad_sender: {
      en: 'The sender must be 3 to 11 letters or digits (at least one letter), a short code of 3 to 8 digits, or a number starting with +: nothing is sent until it is fixed.',
      fr: "L'émetteur doit faire 3 à 11 lettres ou chiffres (dont au moins une lettre), être un code court de 3 à 8 chiffres, ou un numéro commençant par + : rien n'est envoyé tant qu'il n'est pas corrigé.",
    },
    no_recipients: {
      en: 'Type the allowed numbers in the configuration: messages go only to them.',
      fr: 'Saisissez les numéros autorisés dans la configuration : les messages ne partent que vers eux.',
    },
    bad_recipients: {
      en: 'The allowed numbers do not read (international format with + or 00, 10 at most): nothing is sent until they are fixed.',
      fr: "Les numéros autorisés sont illisibles (format international avec + ou 00, 10 au plus) : rien n'est envoyé tant qu'ils ne sont pas corrigés.",
    },
    config_unread: (seconds) => ({
      en: `The configuration could not be read from Gladys: new try in ${seconds} s.`,
      fr: `La configuration n'a pas pu être lue depuis Gladys : nouvel essai dans ${seconds} s.`,
    }),
    refused: {
      en: 'Sinch refused the API token at the last send (401): no scene uses it any more. Check the region, the service plan ID and the token, type other ones, or try them with "Send a test SMS".',
      fr: "Sinch a refusé le jeton d'API au dernier envoi (401) : plus aucune scène ne l'utilise. Vérifiez la région, l'identifiant de service plan et le jeton, saisissez-en d'autres, ou essayez-les avec « Envoyer un SMS de test ».",
    },
    paused: (time, why) => ({
      en: `Sinch ${why === 'rate_limited' ? 'asked to slow down (429)' : 'is failing (5xx)'}: nothing is sent before ${time}.`,
      fr: `Sinch ${why === 'rate_limited' ? 'a demandé de ralentir (429)' : 'est en panne (5xx)'} : rien n'est envoyé avant ${time}.`,
    }),
    forbidden: {
      en: 'Sinch refused to perform the last send (403): check the service plan in the Sinch dashboard.',
      fr: "Sinch a refusé d'effectuer le dernier envoi (403) : vérifiez le service plan dans le tableau de bord Sinch.",
    },
    account: {
      en: 'Sinch says the account is blocked (blocked_account): contact Sinch.',
      fr: 'Sinch dit que le compte est bloqué (blocked_account) : contactez Sinch.',
    },
    not_found: {
      en: 'Sinch does not know this service plan ID in the chosen region (404): check both in the configuration.',
      fr: 'Sinch ne connaît pas cet identifiant de service plan dans la région choisie (404) : vérifiez les deux dans la configuration.',
    },
    ready: (cap, region) => ({
      en: `Ready (region ${region.toUpperCase()}): messages leave only from a scene action or the test button, to the allowed numbers, ${cap} SMS per 24 hours at most.`,
      fr: `Prêt (région ${region.toUpperCase()}) : un message ne part que d'une action de scène ou du bouton de test, vers les numéros autorisés, ${cap} SMS par 24 heures au plus.`,
    }),
    data_unwritable: {
      en: ' /data could not be written: until it is, 2 SMS per 24 hours at most leave.',
      fr: " /data n'a pas pu être écrit : tant qu'il ne l'est pas, 2 SMS par 24 heures au plus partent.",
    },
    data_unreadable: {
      en: ' /data is unreadable: until it is read, 2 SMS per 24 hours at most leave.',
      fr: " /data est illisible : tant qu'il n'est pas lu, 2 SMS par 24 heures au plus partent.",
    },
  },

  // Why a message did not leave, or may have left.
  reason: {
    no_plan: { en: 'no service plan ID', fr: "pas d'identifiant de service plan" },
    bad_plan: {
      en: 'the service plan ID does not read',
      fr: "l'identifiant de service plan est illisible",
    },
    no_token: { en: 'no API token', fr: "pas de jeton d'API" },
    bad_token: { en: 'the API token does not read', fr: "le jeton d'API est illisible" },
    bad_sender: { en: 'the sender does not read', fr: "l'émetteur est illisible" },
    data_pending: { en: '/data is not read yet', fr: "/data n'est pas encore lu" },
    data_unsafe: {
      en: '/data is unreadable or could not be written: 2 SMS per 24 hours at most',
      fr: "/data est illisible ou n'a pas pu être écrit : 2 SMS par 24 heures au plus",
    },
    config_unread: {
      en: 'the configuration is not read yet',
      fr: "la configuration n'est pas encore lue",
    },
    no_recipients: {
      en: 'no allowed number in the configuration',
      fr: 'aucun numéro autorisé dans la configuration',
    },
    bad_recipients: {
      en: 'the allowed numbers of the configuration do not read',
      fr: 'les numéros autorisés de la configuration sont illisibles',
    },
    bad_number: {
      en: 'a number does not read (international format with + or 00)',
      fr: 'un numéro est illisible (format international avec + ou 00)',
    },
    national: {
      en: 'a number is written without its country code (start it with + or 00)',
      fr: 'un numéro est écrit sans son indicatif de pays (commencez-le par + ou 00)',
    },
    not_listed: {
      en: 'a number is not among the allowed numbers of the configuration',
      fr: "un numéro n'est pas parmi les numéros autorisés de la configuration",
    },
    empty_text: { en: 'the text is empty', fr: 'le texte est vide' },
    queue_full: {
      en: 'too many messages waiting for their turn',
      fr: 'trop de messages attendent leur tour',
    },
    time: { en: 'no time left for the request', fr: 'plus le temps de faire la requête' },
    stopped: { en: 'the integration stopped', fr: "l'intégration s'est arrêtée" },
    paused: { en: 'Sinch asked for a pause', fr: 'Sinch a demandé une pause' },
    cap: {
      en: 'the cap of SMS per 24 hours is reached',
      fr: 'le plafond de SMS par 24 heures est atteint',
    },
    refused: {
      en: 'the API token was refused (401)',
      fr: "le jeton d'API a été refusé (401)",
    },
    forbidden: { en: 'refused by Sinch (403)', fr: 'refusé par Sinch (403)' },
    account: { en: 'account blocked (blocked_account)', fr: 'compte bloqué (blocked_account)' },
    recipient: {
      en: 'number type not allowed in this region (illegal_number_type)',
      fr: 'type de numéro non autorisé dans cette région (illegal_number_type)',
    },
    not_found: {
      en: 'service plan ID unknown in this region (404)',
      fr: 'identifiant de service plan inconnu dans cette région (404)',
    },
    invalid: { en: 'refused by Sinch (400)', fr: 'refusé par Sinch (400)' },
    rate_limited: {
      en: 'Sinch asked to slow down (429)',
      fr: 'Sinch a demandé de ralentir (429)',
    },
    server: { en: 'Sinch failed (5xx)', fr: 'Sinch en panne (5xx)' },
    timeout: { en: 'Sinch did not answer in time', fr: "Sinch n'a pas répondu à temps" },
    network: { en: 'network error', fr: 'erreur réseau' },
    redirect: { en: 'unexpected redirect', fr: 'redirection inattendue' },
    http: { en: 'unexpected answer', fr: 'réponse inattendue' },
    too_large: { en: 'answer too large', fr: 'réponse trop grande' },
    unreadable: { en: 'answer that does not read', fr: 'réponse illisible' },
    unknown_status: { en: 'answer without a batch ID', fr: 'réponse sans identifiant de lot' },
  },

  /** The summary of a send, for the scene log and the test button. */
  summary({ accepted, uncertain, notSent, reasons, truncated }) {
    const why = (lang) => [...reasons].map((r) => T.reason[r]?.[lang] ?? r).join(', ');
    const parts = { en: [], fr: [] };
    if (accepted) {
      parts.en.push(`${accepted} SMS accepted by Sinch`);
      parts.fr.push(`${accepted} SMS accepté(s) par Sinch`);
    }
    if (uncertain) {
      parts.en.push(
        `${uncertain} sent without confirmation (may have left: not tried again, to avoid a second paid message)`,
      );
      parts.fr.push(
        `${uncertain} envoyé(s) sans confirmation (a pu partir : pas de nouvel essai, pour éviter un second message payant)`,
      );
    }
    if (notSent) {
      parts.en.push(`${notSent} not sent`);
      parts.fr.push(`${notSent} non envoyé(s)`);
    }
    let en = parts.en.join('; ');
    let fr = parts.fr.join(' ; ');
    if (reasons.size) {
      en += ` (${why('en')})`;
      fr += ` (${why('fr')})`;
    }
    if (truncated) {
      en += '. The text was cut to the maximum number of parts per message.';
      fr += '. Le texte a été coupé au nombre maximal de parties par message.';
    }
    return { en: `${en}.`.replace('..', '.'), fr: `${fr}.`.replace('..', '.') };
  },

  check: {
    ok: (count) => ({
      en: `Sinch accepted the region, the service plan ID and the token.${count === undefined ? '' : ` Batches of the last 14 days: ${count}.`}`,
      fr: `Sinch a accepté la région, l'identifiant de service plan et le jeton.${count === undefined ? '' : ` Lots des 14 derniers jours : ${count}.`}`,
    }),
    refused: {
      en: 'Sinch refused the token when listing the batches (401). Check the region, the service plan ID and the token. This alone does not block sending: the "Send a test SMS" button tells whether they can send.',
      fr: "Sinch a refusé le jeton à la lecture des lots (401). Vérifiez la région, l'identifiant de service plan et le jeton. Cela seul ne bloque pas l'envoi : le bouton « Envoyer un SMS de test » dit s'ils peuvent envoyer.",
    },
    refused_blocked: {
      en: 'Sinch refused the token when listing the batches (401), and had already refused it for sending: scenes still do not use it. Type other credentials, or try them with "Send a test SMS".',
      fr: "Sinch a refusé le jeton à la lecture des lots (401), et l'avait déjà refusé à l'envoi : les scènes ne l'utilisent toujours pas. Saisissez d'autres identifiants, ou essayez-les avec « Envoyer un SMS de test ».",
    },
  },

  testText: 'Gladys: test SMS from the Sinch integration.',
};

/** An Error for a scene log: English first, then French. */
export function sceneError(message) {
  return new Error(`${message.en} | ${message.fr}`);
}

/** A reason alone, as a two-language message. */
export function reasonMessage(code, prefix = { en: 'Nothing sent', fr: 'Rien envoyé' }) {
  const r = T.reason[code] ?? { en: code, fr: code };
  return { en: `${prefix.en}: ${r.en}.`, fr: `${prefix.fr} : ${r.fr}.` };
}
