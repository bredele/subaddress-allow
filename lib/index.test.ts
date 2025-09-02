import test from 'node:test';
import assert from 'node:assert';
import subaddress from './index.js';

// Mock getUserFromEmail for async function test
const getUserFromEmail = async (email: string) => {
  if (email.includes('premium')) {
    return { plan: 'premium' };
  }
  return { plan: 'basic' };
};

test('allow all subaddresses for a given domain', async () => {
  // Domain in allow list - should preserve subaddress
  const result1 = await subaddress('john+hello@doe.com', ['doe.com']);
  assert.strictEqual(result1, 'john+hello@doe.com');

  // Domain not in allow list - should strip subaddress
  const result2 = await subaddress('jane+world@smith.com', ['doe.com']);
  assert.strictEqual(result2, 'jane@smith.com');
});

test('allow all subaddresses for a given email address', async () => {
  const allow = ['jane@smith.com'];
  
  // Base email in allow list - should preserve any subaddress
  const result1 = await subaddress('jane+world@smith.com', allow);
  assert.strictEqual(result1, 'jane+world@smith.com');
  
  const result2 = await subaddress('jane+hello@smith.com', allow);
  assert.strictEqual(result2, 'jane+hello@smith.com');
});

test('allow a specific subaddress', async () => {
  const allowSpecific = ['jane+world@smith.com'];
  
  // Specific subaddress not in allow list - should strip
  const result1 = await subaddress('jane+hello@smith.com', allowSpecific);
  assert.strictEqual(result1, 'jane@smith.com');
  
  // Specific subaddress in allow list - should preserve
  const result2 = await subaddress('jane+world@smith.com', allowSpecific);
  assert.strictEqual(result2, 'jane+world@smith.com');
});

test('using a function to determine if subaddress should be allowed', async () => {
  const allowAdminPredicate = (email: string) => email.includes('+admin');
  
  // Function returns true - should preserve subaddress
  const result1 = await subaddress('john+admin@doe.com', allowAdminPredicate);
  assert.strictEqual(result1, 'john+admin@doe.com');
  
  // Function returns false - should strip subaddress
  const result2 = await subaddress('john+user@doe.com', allowAdminPredicate);
  assert.strictEqual(result2, 'john@doe.com');
});

test('using an async function for complex allow logic', async () => {
  const asyncPredicate = async (email: string) => {
    const user = await getUserFromEmail(email);
    return user?.plan === 'premium';
  };
  
  // Async function returns true - should preserve subaddress
  const result1 = await subaddress('user+premium@example.com', asyncPredicate);
  assert.strictEqual(result1, 'user+premium@example.com');
  
  // Async function returns false - should strip subaddress
  const result2 = await subaddress('user+basic@example.com', asyncPredicate);
  assert.strictEqual(result2, 'user@example.com');
});

test('edge cases and error scenarios', async () => {
  // Invalid email addresses
  const result1 = await subaddress('invalid-email', ['domain.com']);
  assert.strictEqual(result1, 'invalid-email'); // @bredele/subaddress handles this
  
  // Empty email
  const result2 = await subaddress('', ['domain.com']);
  assert.strictEqual(result2, '');
  
  // Empty allow list
  const result3 = await subaddress('test+sub@example.com', []);
  assert.strictEqual(result3, 'test@example.com');
  
  // Function throws error - should fall back to stripping subaddress
  const errorPredicate = () => {
    throw new Error('Predicate error');
  };
  const result4 = await subaddress('test+sub@example.com', errorPredicate);
  assert.strictEqual(result4, 'test@example.com');
  
  // Async function throws error - should fall back to stripping subaddress
  const asyncErrorPredicate = async () => {
    throw new Error('Async predicate error');
  };
  const result5 = await subaddress('test+sub@example.com', asyncErrorPredicate);
  assert.strictEqual(result5, 'test@example.com');
});

test('performance optimization with large allow lists', async () => {
  // Create large allow list to test Set optimization
  const largeAllowList = Array.from({ length: 100 }, (_, i) => `domain${i}.com`);
  largeAllowList.push('example.com');
  
  // Should use Set internally and find the match efficiently
  const result1 = await subaddress('test+sub@example.com', largeAllowList);
  assert.strictEqual(result1, 'test+sub@example.com');
  
  // Should use Set internally and not find match
  const result2 = await subaddress('test+sub@notfound.com', largeAllowList);
  assert.strictEqual(result2, 'test@notfound.com');
});

test('priority order: exact email > base email > domain', async () => {
  // Test priority when multiple matches are possible
  const allowList = [
    'example.com',           // domain match
    'user@example.com',      // base email match  
    'user+specific@example.com'  // exact match
  ];
  
  // Exact match should take priority
  const result1 = await subaddress('user+specific@example.com', allowList);
  assert.strictEqual(result1, 'user+specific@example.com');
  
  // Base email match should take priority over domain
  const result2 = await subaddress('user+different@example.com', allowList);
  assert.strictEqual(result2, 'user+different@example.com');
  
  // Only domain match available
  const result3 = await subaddress('other+sub@example.com', allowList);
  assert.strictEqual(result3, 'other+sub@example.com');
});
