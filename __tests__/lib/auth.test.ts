import { validatePassword, hashPassword, verifyPassword } from '@/lib/auth'
import bcrypt from 'bcryptjs'

// Mock bcrypt
jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}))

describe('Auth utilities', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('validatePassword', () => {
    it('accepts valid passwords', () => {
      expect(validatePassword('Password123!')).toBe(true)
      expect(validatePassword('MySecurePass1')).toBe(true)
      expect(validatePassword('ComplexP@ssw0rd')).toBe(true)
    })

    it('rejects passwords that are too short', () => {
      expect(validatePassword('Pass1!')).toBe(false)
      expect(validatePassword('12345')).toBe(false)
      expect(validatePassword('')).toBe(false)
    })

    it('rejects passwords without numbers', () => {
      expect(validatePassword('PasswordWithoutNumber!')).toBe(false)
      expect(validatePassword('OnlyLetters')).toBe(false)
    })

    it('rejects passwords without letters', () => {
      expect(validatePassword('12345678!')).toBe(false)
      expect(validatePassword('123456789')).toBe(false)
    })

    it('accepts passwords with special characters', () => {
      expect(validatePassword('Password123!')).toBe(true)
      expect(validatePassword('MyPass@123')).toBe(true)
      expect(validatePassword('Secure#Pass1')).toBe(true)
    })

    it('handles edge cases', () => {
      expect(validatePassword(null as any)).toBe(false)
      expect(validatePassword(undefined as any)).toBe(false)
      expect(validatePassword(123 as any)).toBe(false)
    })
  })

  describe('hashPassword', () => {
    it('hashes password correctly', async () => {
      const mockHash = 'hashedpassword123'
      ;(bcrypt.hash as jest.Mock).mockResolvedValue(mockHash)

      const result = await hashPassword('password123')

      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 12)
      expect(result).toBe(mockHash)
    })

    it('handles hashing errors', async () => {
      ;(bcrypt.hash as jest.Mock).mockRejectedValue(new Error('Hashing failed'))

      await expect(hashPassword('password123')).rejects.toThrow('Hashing failed')
    })
  })

  describe('verifyPassword', () => {
    it('verifies correct password', async () => {
      ;(bcrypt.compare as jest.Mock).mockResolvedValue(true)

      const result = await verifyPassword('password123', 'hashedpassword')

      expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'hashedpassword')
      expect(result).toBe(true)
    })

    it('rejects incorrect password', async () => {
      ;(bcrypt.compare as jest.Mock).mockResolvedValue(false)

      const result = await verifyPassword('wrongpassword', 'hashedpassword')

      expect(bcrypt.compare).toHaveBeenCalledWith('wrongpassword', 'hashedpassword')
      expect(result).toBe(false)
    })

    it('handles verification errors', async () => {
      ;(bcrypt.compare as jest.Mock).mockRejectedValue(new Error('Verification failed'))

      await expect(verifyPassword('password123', 'hashedpassword')).rejects.toThrow('Verification failed')
    })
  })
})