<?php

namespace App\Services;

use RuntimeException;

class EncryptionService
{
    private const CIPHER = 'aes-256-gcm';

    public function key(): string
    {
        $raw = (string) (config('app.key') ?: config('services.backup.encryption_key'));
        if ($raw === '') {
            throw new RuntimeException('Application APP_KEY or ALVINA_BACKUP_ENCRYPTION_KEY must be configured before encrypting backups.');
        }

        if (str_starts_with($raw, 'base64:')) {
            $decoded = base64_decode(substr($raw, 7), true);
            if ($decoded !== false && strlen($decoded) >= 32) {
                return substr($decoded, 0, 32);
            }
        }

        return hash('sha256', $raw, true);
    }

    public function encryptJson(array $payload): string
    {
        $plaintext = json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
        $iv = random_bytes(12);
        $tag = '';
        $ciphertext = openssl_encrypt($plaintext, self::CIPHER, $this->key(), OPENSSL_RAW_DATA, $iv, $tag);

        if ($ciphertext === false || strlen($tag) !== 16) {
            throw new RuntimeException('AES-256-GCM encryption failed.');
        }

        return json_encode([
            'alg' => 'AES-256-GCM',
            'iv' => base64_encode($iv),
            'tag' => base64_encode($tag),
            'data' => base64_encode($ciphertext),
        ], JSON_THROW_ON_ERROR);
    }

    public function decryptJson(string $envelopeJson): array
    {
        $env = json_decode($envelopeJson, true, 512, JSON_THROW_ON_ERROR);
        if (! is_array($env) || ($env['alg'] ?? '') !== 'AES-256-GCM') {
            throw new RuntimeException('Unsupported encrypted envelope format.');
        }

        $iv = base64_decode((string) $env['iv'], true);
        $tag = base64_decode((string) $env['tag'], true);
        $ciphertext = base64_decode((string) $env['data'], true);

        $plaintext = openssl_decrypt($ciphertext, self::CIPHER, $this->key(), OPENSSL_RAW_DATA, $iv, $tag);
        if ($plaintext === false) {
            throw new RuntimeException('Decryption failed: authentication tag mismatch.');
        }

        return json_decode($plaintext, true, 512, JSON_THROW_ON_ERROR);
    }

    public function stripSecrets(mixed $value): mixed
    {
        $secretKeys = [
            'password', 'password_hash', 'api_key', 'apiKey', 'secret', 'secret_key',
            'secretKey', 'token', 'token_hash', 'encrypted_secret', 'encrypted_credentials',
            'hashed_recovery_codes', 'access_token', 'refresh_token',
        ];

        if (! is_array($value)) {
            return $value;
        }

        $clean = [];
        foreach ($value as $k => $v) {
            if (is_string($k) && in_array($k, $secretKeys, true)) {
                continue;
            }
            $clean[$k] = is_array($v) ? $this->stripSecrets($v) : $v;
        }

        return $clean;
    }
}
