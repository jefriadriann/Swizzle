import config from 'eslint-config-next/core-web-vitals'
const settings = [...config, {ignores: ['.next/**', 'next-env.d.ts']}]
export default settings
