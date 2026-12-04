/**
 * Telefone da pessoa e a mensagem de acesso (issue 078, itens 72 e 111).
 * Funções puras, para ter teste.
 *
 * Só telefone, de propósito: a LGPD (art. 6º, III) manda guardar só o dado
 * necessário, e o único uso do telefone no Valide é mandar o acesso.
 */

/** Só os dígitos; o servidor guarda assim */
export function phoneDigits(text: string): string {
  return text.replace(/\D/g, "")
}

/** "(71) 99123-4456", "(71) 3334-8890"; o que não tiver 10 ou 11 dígitos volta como veio */
export function formatPhone(digits: string): string {
  const d = phoneDigits(digits)
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return digits
}

/** Opcional. Preenchido, precisa do DDD e do número: 10 dígitos (fixo) ou 11 (celular, com o 9) */
export function phoneError(text: string): string | null {
  const d = phoneDigits(text)
  if (d.length === 0) return null
  if (d.length < 10 || d.length > 11 || d.startsWith("0") || (d.length === 11 && d[2] !== "9")) {
    return "Escreva o DDD e o número, como (71) 99123-4456."
  }
  return null
}

/** Abre a conversa no WhatsApp com a mensagem escrita (clique para conversar, faq.whatsapp.com) */
export function whatsappHref(phone: string, message: string): string {
  return `https://wa.me/55${phoneDigits(phone)}?text=${encodeURIComponent(message)}`
}

/**
 * A mensagem que quem administra passa para a pessoa: usuário, senha, onde
 * entrar e o lembrete de trocar a senha. Montada no navegador; nunca guardada.
 */
export function accessMessage({
  name,
  login,
  password,
  company,
  loginUrl,
  isNew,
}: {
  name: string
  login: string
  password: string
  company: string
  loginUrl: string
  /** pessoa nova (acesso) ou senha trocada (senha nova) */
  isNew: boolean
}): string {
  const first = name.trim().split(/\s+/)[0] ?? name
  return [
    isNew
      ? `Olá, ${first}! Seu acesso ao Valide da ${company}:`
      : `Olá, ${first}! Sua senha nova do Valide da ${company}:`,
    `Usuário: ${login}`,
    `Senha: ${password}`,
    `Entre em ${loginUrl} e troque a senha em Meu perfil.`,
  ].join("\n")
}
