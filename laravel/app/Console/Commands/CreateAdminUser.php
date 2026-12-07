<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class CreateAdminUser extends Command
{
    protected $signature = 'admin:create
        {--name= : Full name of the administrator}
        {--email= : Administrator login email address}
        {--role= : Role (Founder, Super Admin, Admin)}
        {--password= : Administrator password (minimum 8 characters)}';

    protected $description = 'Create an administrator user interactively without default passwords';

    public function handle(): int
    {
        $name = trim((string) ($this->option('name') ?: $this->ask('Administrator Full Name')));
        if ($name === '') {
            $this->error('Administrator name cannot be empty.');
            return self::FAILURE;
        }

        $email = strtolower(trim((string) ($this->option('email') ?: $this->ask('Administrator Email'))));
        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->error('Please provide a valid email address.');
            return self::FAILURE;
        }

        if (User::where('email', $email)->exists()) {
            $this->error("An account with email '{$email}' already exists.");
            return self::FAILURE;
        }

        $allowedRoles = ['Founder', 'Super Admin', 'Admin'];
        $role = (string) ($this->option('role') ?: $this->choice('Select Administrator Role', $allowedRoles, 0));
        if (! in_array($role, $allowedRoles, true)) {
            $this->error('Invalid role selected. Allowed roles: Founder, Super Admin, Admin.');
            return self::FAILURE;
        }

        $password = (string) ($this->option('password') ?? '');
        if ($password === '') {
            $password = (string) $this->secret('Enter Password (minimum 8 characters)');
            $confirm = (string) $this->secret('Confirm Password');

            if ($password !== $confirm) {
                $this->error('Passwords do not match.');
                return self::FAILURE;
            }
        }

        if (strlen($password) < 8) {
            $this->error('Password must be at least 8 characters long.');
            return self::FAILURE;
        }

        $user = User::create([
            'name' => $name,
            'email' => $email,
            'role' => $role,
            'granted_permissions' => ['*'],
            'is_active' => true,
            'two_factor_enabled' => false,
            'password' => Hash::make($password),
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        $this->info("Administrator account created cleanly for {$user->email} ({$user->role}).");

        return self::SUCCESS;
    }
}
