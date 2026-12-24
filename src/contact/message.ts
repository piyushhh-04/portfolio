export const fields = { name: 'Full name', email: 'Email', subject: 'Subject', message: 'Message' }
export type Field = keyof typeof fields
export type Message = Record<Field, string>
export const keys = Object.keys(fields) as Field[]
export const limits = { name: 100, email: 254, subject: 150, message: 4000 }
export function validate(raw: Message) {
  const data = { ...raw },
    errors: Partial<Message> = {}
  for (const key of keys) {
    const value = raw[key]
    if (typeof value !== 'string') {
      errors[key] = 'Enter text.'
      continue
    }
    data[key] = value.trim()
    if (key !== 'subject' && !data[key])
      errors[key] = 'Please enter your ' + fields[key].toLowerCase() + '.'
    else if (value.length > limits[key]) errors[key] = 'Use at most ' + limits[key] + ' characters.'
    else if (key !== 'message' && /[\r\n\0]/.test(value)) errors[key] = 'Use a single line.'
    else if (key === 'email' && !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(data.email))
      errors[key] = 'Enter a valid email address.'
  }
  return { data, errors }
}
export function body(data: Message) {
  return data.message + '\n\n' + data.name + '\n' + data.email
}
