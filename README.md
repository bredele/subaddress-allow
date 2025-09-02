# subaddress-allow

Conditionally preserve email subaddresses using allow lists or custom async functions - strip `user+tag@domain.com` to `user@domain.com` when not allowed.

## Installation

```sh
npm install @bredele/subaddress-allow
```

## Usage

```ts
import subaddress from '@bredele/subaddress-allow'

// allow all subaddresses for a given domain
await subaddress('john+hello@doe.com', ['doe.com'])
// => john+hello@doe.com

await subaddress('jane+world@smith.com', ['doe.com'])
// => jane@smith.com


// allow all subaddresses for a given email address
const allow = ['jane@smith.com']
await subaddress('jane+world@smith.com', allow)
// => jane+world@smith.com
await subaddress('jane+hello@smith.com', allow)
// => jane+hello@smith.com

// allow a specific subaddress
const allowSpecific = ['jane+world@smith.com']
await subaddress('jane+hello@smith.com', allowSpecific)
// => jane@smith.com
await subaddress('jane+world@smith.com', allowSpecific)
// => jane+world@smith.com

// using a function to determine if subaddress should be allowed
await subaddress('john+admin@doe.com', (email) => {
  return email.includes('+admin')
})
// => john+admin@doe.com

await subaddress('john+user@doe.com', (email) => {
  return email.includes('+admin')
})
// => john@doe.com

// using an async function for complex allow logic
await subaddress('user+premium@example.com', async (email) => {
  const user = await getUserFromEmail(email)
  return user?.plan === 'premium'
})
// => user+premium@example.com (if user has premium plan)
// => user@example.com (if user doesn't have premium plan)
```
