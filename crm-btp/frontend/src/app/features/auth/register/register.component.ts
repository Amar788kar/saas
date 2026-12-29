import { Component, inject, isDevMode, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-header">
          <div class="auth-logo">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 21h18M3 10h18M3 7l9-4 9 4M4 10v11M20 10v11M8 14v4M12 14v4M16 14v4"/>
            </svg>
          </div>
          <h1>Inscription Entreprise BTP</h1>
          <p class="auth-subtitle">Créez votre espace de gestion de chantiers et devis en Algérie</p>
        </div>

        <div *ngIf="errorMessage()" class="alert alert-danger">
          <span>{{ errorMessage() }}</span>
        </div>

        <form [formGroup]="registerForm" (ngSubmit)="onSubmit()">
          <div class="section-title">1. Informations de l'Entreprise</div>
          
          <div class="form-row">
            <div class="form-group flex-1">
              <label>Nom de l'entreprise / Raison sociale *</label>
              <input type="text" formControlName="company_name" placeholder="Ex: SARL Atlas Bâtiment" />
            </div>
            <div class="form-group flex-1">
              <label>Wilaya d'implantation *</label>
              <select formControlName="wilaya">
                <option value="16 - Alger">16 - Alger</option>
                <option value="31 - Oran">31 - Oran</option>
                <option value="25 - Constantine">25 - Constantine</option>
                <option value="19 - Sétif">19 - Sétif</option>
                <option value="09 - Blida">09 - Blida</option>
                <option value="35 - Boumerdès">35 - Boumerdès</option>
                <option value="15 - Tizi Ouzou">15 - Tizi Ouzou</option>
                <option value="06 - Béjaïa">06 - Béjaïa</option>
                <option value="13 - Tlemcen">13 - Tlemcen</option>
                <option value="30 - Ouargla">30 - Ouargla</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group flex-1">
              <label>Numéro de Téléphone *</label>
              <input type="tel" formControlName="phone" placeholder="0550 00 00 00" autocomplete="tel" />
              <span *ngIf="registerForm.get('phone')?.touched && registerForm.get('phone')?.invalid" class="field-error">
                Numéro algérien invalide (ex : 0550 12 34 56).
              </span>
            </div>
            <div class="form-group flex-1">
              <label>Secteur / Corps d'état</label>
              <select formControlName="trade_specialty">
                <option value="TOUS_CORPS_ETAT">Entreprise Générale / Tous Corps d'État</option>
                <option value="MACONNERIE">Gros Œuvre & Maçonnerie</option>
                <option value="PLOMBERIE">Plomberie & Chauffage</option>
                <option value="ELECTRICITE">Électricité & Énergie Solaire</option>
                <option value="PEINTURE_PLATRERIE">Peinture & Plâtrerie (BA13)</option>
                <option value="CLIMATISATION">Climatisation & Ventilation (HVAC)</option>
                <option value="CARRELAGE">Carrelage & Revêtements</option>
                <option value="MENUISERIE">Menuiserie Aluminium / Bois / PVC</option>
              </select>
            </div>
          </div>

          <div class="section-title">2. Responsable / Gérant</div>

          <div class="form-row">
            <div class="form-group flex-1">
              <label>Prénom *</label>
              <input type="text" formControlName="first_name" placeholder="Mohamed" />
            </div>
            <div class="form-group flex-1">
              <label>Nom *</label>
              <input type="text" formControlName="last_name" placeholder="Amrani" />
            </div>
          </div>

          <div class="form-group">
            <label>Email professionnel *</label>
            <input type="email" formControlName="email" placeholder="contact&#64;atlas-batiment.dz" autocomplete="email" />
            <span *ngIf="registerForm.get('email')?.touched && registerForm.get('email')?.invalid" class="field-error">
              Veuillez saisir une adresse email valide.
            </span>
          </div>

          <div class="form-group">
            <label>Mot de passe *</label>
            <input type="password" formControlName="password" placeholder="••••••••" autocomplete="new-password" />
            <span class="field-hint" [class.field-error]="registerForm.get('password')?.touched && registerForm.get('password')?.invalid">
              8 caractères minimum, avec une majuscule, une minuscule et un chiffre.
            </span>
          </div>

          <button type="submit" class="btn btn-primary submit-btn" [disabled]="loading()">
            <span *ngIf="!loading()">Créer mon espace BTP CRM</span>
            <span *ngIf="loading()">Création en cours...</span>
          </button>
        </form>

        <div class="auth-footer">
          <p>Vous avez déjà un compte ? <a routerLink="/auth/login">Se connecter</a></p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: radial-gradient(circle at 10% 20%, #1e293b 0%, #0f172a 90%);
      padding: 32px 16px;
    }

    .auth-card {
      background: var(--bg-surface);
      border-radius: var(--radius-lg);
      padding: 36px;
      width: 100%;
      max-width: 620px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2);
    }

    .auth-header {
      text-align: center;
      margin-bottom: 24px;
    }

    .auth-logo {
      width: 48px;
      height: 48px;
      margin: 0 auto 12px;
      border-radius: 12px;
      background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    h1 {
      font-size: 1.35rem;
      margin-bottom: 4px;
    }

    .auth-subtitle {
      font-size: 0.85rem;
      color: #64748b;
    }

    .section-title {
      font-size: 0.825rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #f97316;
      margin: 16px 0 10px;
      border-bottom: 1px solid #fed7aa;
      padding-bottom: 4px;
    }

    .form-row {
      display: flex;
      gap: 16px;
    }

    .flex-1 {
      flex: 1;
    }

    .submit-btn {
      width: 100%;
      padding: 12px;
      margin-top: 12px;
    }

    .auth-footer {
      text-align: center;
      margin-top: 20px;
      font-size: 0.85rem;
      color: #64748b;

      a {
        color: var(--primary);
        font-weight: 600;
      }
    }
  `],
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  loading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  private readonly devMode = isDevMode();

  registerForm: FormGroup = this.fb.group({
    company_name: ['', [Validators.required]],
    wilaya: ['16 - Alger', [Validators.required]],
    // Same rule as backend IsValidAlgerianPhone (spaces, dots and dashes allowed)
    phone: ['', [Validators.required, Validators.pattern(/^(?:\+213|00213|0)[\s.-]*(?:[567](?:[\s.-]*\d){8}|[234](?:[\s.-]*\d){7})$/)]],
    trade_specialty: ['TOUS_CORPS_ETAT'],
    first_name: ['', [Validators.required]],
    last_name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    // Same rule as backend IsStrongPassword
    password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)]],
  });

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const formVal = this.registerForm.value;
    const payload: any = {
      company_name: formVal.company_name,
      trade_name: formVal.company_name,
      legal_form: 'SARL',
      wilaya: formVal.wilaya,
      company_phone: formVal.phone,
      company_email: formVal.email,
      first_name: formVal.first_name,
      last_name: formVal.last_name,
      email: formVal.email,
      password: formVal.password,
    };

    this.authService.register(payload).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        // Dev-only offline fallback: backend unreachable (never on validation/conflict errors)
        if (!(this.devMode && (err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504))) {
          this.errorMessage.set(
            err.status === 0 || err.status >= 500
              ? 'Serveur injoignable. Veuillez réessayer dans quelques instants.'
              : err.error?.message || "Impossible de créer le compte. Vérifiez les informations saisies."
          );
          return;
        }
        const now = new Date().toISOString();
        const mockUser = {
          id: 'new-user-1',
          company_id: 'new-comp-1',
          first_name: formVal.first_name,
          last_name: formVal.last_name,
          email: formVal.email,
          role_id: 1,
          role_code: 'ADMIN' as const,
          role_name: 'Gérant',
          status: 'ACTIVE' as const,
          created_at: now,
          updated_at: now,
        };
        const mockCompany = {
          id: 'new-comp-1',
          name: formVal.company_name,
          trade_name: formVal.company_name,
          legal_form: 'SARL',
          wilaya: formVal.wilaya,
          phone: formVal.phone,
          email: formVal.email,
          currency: 'DZD',
          plan: 'PRO' as const,
          status: 'ACTIVE' as const,
          created_at: now,
          updated_at: now,
        };
        this.authService.updateCurrentUser(mockUser);
        this.authService.updateCurrentCompany(mockCompany);
        localStorage.setItem('crm_btp_access_token', 'mock_jwt_token');
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
    });
  }
}
