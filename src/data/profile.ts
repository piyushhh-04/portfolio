export type Portrait = { src: string; alt: string; position?: string; revealSrc?: string }
const email = 'piyushrathod8204@gmail.com',
  phone = '+91 9265704259'
export const profile = {
  name: 'Piyush Rathod',
  email,
  phone,
  mailto: 'mailto:' + email,
  tel: 'tel:' + phone.replace(/ /g, ''),
  github: 'https://github.com/piyushhh-04',
  linkedin: 'https://www.linkedin.com/in/piyushrathod-dev/',
  whatsapp: 'https://wa.me/919265704259?s=t',
  instagram: 'https://www.instagram.com/piyuxhhhhh.____?knvt=OWwxa2thYnRvOXgx',
  resume: '/Piyush-Rathod.pdf',
  portrait: {
    src: '/images/piyush.webp',
    alt: 'Piyush Rathod',
    revealSrc: '/images/piyush-mono.jpg',
  } as Portrait | null,
  role: {
    title: 'Python Intern',
    company: 'Toshal Infotech Pvt Ltd',
    place: 'Surat, Gujarat',
    year: '2026',
    certificate: null as string | null,
  },
  education: [
    [
      '2023–2027',
      'B.Tech in Computer Engineering',
      'CGP Institute of Technology (CGPIT), Uka Tarsadia University, Gujarat',
    ],
    ['2023', 'Higher Secondary, Science', 'M & R Tata High School, Bilimora, Gujarat'],
  ],
}
