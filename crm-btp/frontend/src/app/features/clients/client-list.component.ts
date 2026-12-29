import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Client, ClientType } from '../../core/models/crm.model';
import { ClientPayload, ClientService } from '../../core/services/client.service';
import { WILAYAS } from '../../core/constants/wilayas';

type ClientForm = Required<ClientPayload> & { status: 'ACTIVE' | 'INACTIVE' };

const EMPTY_FORM = (): ClientForm => ({
  type: 'INDIVIDUAL',
  name: '',
  phone: '',
  email: '',
  address: '',
  wilaya: '16 - Alger',
  commune: '',
  notes: '',
  source: '',
  nif: '',
  nis: '',
  rc: '',
  status: 'ACTIVE',
});

// Same rule as backend pkg/validator IsValidAlgerianPhone (spaces, dots, dashes allowed)
const DZ_PHONE = /^(?:\+213|00213|0)[\s.-]*(?:[567](?:[\s.-]*\d){8}|[234](?:[\s.-]*\d){7})$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

@Component({
  selector: 'app-client-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="clients-container">
      <!-- HEADER -->
      <div class="page-header">
        <div>
          <h2>Répertoire Clients & Maîtres d'Ouvrage</h2>
          <p class="page-subtitle">Particuliers, promoteurs, entreprises et organismes de votre entreprise</p>
        </div>
        <button class="btn btn-primary" (click)="openCreate()">+ Ajouter un client</button>
      </div>

      <!-- KPI -->
      <div class="kpi-row">
        <div class="kpi card">
          <span class="kpi-label">Total clients</span>
          <span class="kpi-value">{{ clients().length }}</span>
        </div>
        <div class="kpi card">
          <span class="kpi-label">Particuliers</span>
          <span class="kpi-value">{{ countByType('INDIVIDUAL') }}</span>
        </div>
        <div class="kpi card">
          <span class="kpi-label">Entreprises & promoteurs</span>
          <span class="kpi-value">{{ countByType('COMPANY') }}</span>
        </div>
        <div class="kpi card">
          <span class="kpi-label">Actifs</span>
          <span class="kpi-value text-success">{{ activeCount() }}</span>
        </div>
      </div>

      <!-- SEARCH & FILTER -->
      <div class="filters-card card">
        <div class="search-input-box">
          <input
            type="search"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
            placeholder="Rechercher par nom, téléphone, email, wilaya, commune, NIF ou RC..."
            aria-label="Rechercher un client"
          />
        </div>
        <div class="filter-group">
          <label for="type-filter">Type :</label>
          <select id="type-filter" [ngModel]="selectedType()" (ngModelChange)="selectedType.set($event)">
            <option value="ALL">Tous</option>
            <option value="INDIVIDUAL">Particuliers</option>
            <option value="COMPANY">Entreprises & promoteurs</option>
          </select>
        </div>
        <div class="filter-group">
          <label for="status-filter">Statut :</label>
          <select id="status-filter" [ngModel]="selectedStatus()" (ngModelChange)="selectedStatus.set($event)">
            <option value="ALL">Tous</option>
            <option value="ACTIVE">Actifs</option>
            <option value="INACTIVE">Inactifs</option>
          </select>
        </div>
      </div>

      <!-- TABLE / STATES -->
      <div class="card table-card">
        <!-- Loading -->
        <div *ngIf="loading()" class="table-skeleton" aria-busy="true">
          <div *ngFor="let i of [1, 2, 3, 4]" class="skeleton sk-row"></div>
        </div>

        <!-- Error -->
        <div *ngIf="!loading() && loadError()" class="empty-state">
          <h3>Impossible de charger les clients</h3>
          <p>{{ loadError() }}</p>
          <button class="btn btn-outline" (click)="load()">Réessayer</button>
        </div>

        <!-- Empty -->
        <div *ngIf="!loading() && !loadError() && clients().length === 0" class="empty-state">
          <h3>Aucun client pour le moment</h3>
          <p>Ajoutez votre premier client ou maître d'ouvrage pour commencer.</p>
          <button class="btn btn-primary" (click)="openCreate()">+ Ajouter un client</button>
        </div>

        <!-- No result for filters -->
        <div *ngIf="!loading() && !loadError() && clients().length > 0 && filteredClients().length === 0" class="empty-state">
          <h3>Aucun résultat</h3>
          <p>Aucun client ne correspond à votre recherche.</p>
        </div>

        <div *ngIf="!loading() && !loadError() && filteredClients().length > 0" class="table-responsive">
          <table class="btp-table">
            <thead>
              <tr>
                <th>Client & type</th>
                <th>Wilaya / commune</th>
                <th>Contact</th>
                <th>Source</th>
                <th>Statut</th>
                <th>Ajouté le</th>
                <th><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let client of filteredClients(); trackBy: trackById" class="client-row" (click)="openProfile(client)">
                <td>
                  <div class="cell-main">{{ client.name }}</div>
                  <div class="cell-sub">
                    <span class="type-pill" [class.company]="client.type === 'COMPANY'">
                      {{ client.type === 'COMPANY' ? 'Entreprise / promoteur' : 'Particulier' }}
                    </span>
                    <span *ngIf="client.rc" class="rc-tag">RC : {{ client.rc }}</span>
                  </div>
                </td>
                <td>
                  <div class="cell-main">{{ client.wilaya || '—' }}</div>
                  <div class="cell-sub">{{ client.commune }}</div>
                </td>
                <td (click)="$event.stopPropagation()">
                  <div class="contact-links">
                    <a *ngIf="client.phone" [href]="'tel:' + client.phone" class="phone-link">{{ client.phone }}</a>
                    <a *ngIf="whatsappUrl(client.phone) as wa" [href]="wa" target="_blank" rel="noopener" class="wa-link">WhatsApp</a>
                    <a *ngIf="client.email" [href]="'mailto:' + client.email" class="mail-link">{{ client.email }}</a>
                    <span *ngIf="!client.phone && !client.email" class="cell-sub">—</span>
                  </div>
                </td>
                <td>{{ client.source || '—' }}</td>
                <td>
                  <span class="badge" [class.badge-active]="client.status === 'ACTIVE'" [class.badge-inactive]="client.status !== 'ACTIVE'">
                    {{ client.status === 'ACTIVE' ? 'Actif' : 'Inactif' }}
                  </span>
                </td>
                <td class="cell-sub-td">{{ client.created_at | date: 'dd/MM/yyyy' }}</td>
                <td (click)="$event.stopPropagation()">
                  <div class="action-buttons">
                    <button class="btn btn-outline btn-xs" (click)="openEdit(client)">Modifier</button>
                    <button class="btn btn-outline btn-xs btn-danger-outline" (click)="askDelete(client)">Supprimer</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- PROFILE MODAL -->
      <div *ngIf="selectedClient() as c" class="modal-backdrop" (click)="selectedClient.set(null)">
        <div class="modal-box modal-xl card" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="profile-header">
            <div class="profile-avatar">{{ initials(c.name) }}</div>
            <div class="profile-title-info">
              <div class="title-row">
                <h3>{{ c.name }}</h3>
                <span class="type-pill" [class.company]="c.type === 'COMPANY'">
                  {{ c.type === 'COMPANY' ? 'Entreprise / promoteur' : 'Particulier' }}
                </span>
              </div>
              <p class="profile-sub">Client depuis le {{ c.created_at | date: 'dd/MM/yyyy' }}</p>
            </div>
            <button class="close-btn" (click)="selectedClient.set(null)" aria-label="Fermer">✕</button>
          </div>

          <div class="profile-tabs" role="tablist">
            <button class="tab-btn" [class.active]="activeTab() === 'infos'" (click)="activeTab.set('infos')">Informations</button>
            <button class="tab-btn" [class.active]="activeTab() === 'projets'" (click)="activeTab.set('projets')">Chantiers</button>
            <button class="tab-btn" [class.active]="activeTab() === 'devis'" (click)="activeTab.set('devis')">Devis</button>
            <button class="tab-btn" [class.active]="activeTab() === 'paiements'" (click)="activeTab.set('paiements')">Paiements</button>
          </div>

          <div class="tab-body">
            <div *ngIf="activeTab() === 'infos'" class="info-grid">
              <div class="info-card card">
                <h4>Coordonnées</h4>
                <div class="field-item"><span class="lbl">Nom / raison sociale</span> <strong>{{ c.name }}</strong></div>
                <div class="field-item"><span class="lbl">Téléphone</span> <span>{{ c.phone || '—' }}</span></div>
                <div class="field-item"><span class="lbl">Email</span> <span>{{ c.email || '—' }}</span></div>
                <div class="field-item"><span class="lbl">Adresse</span> <span>{{ c.address || '—' }}</span></div>
                <div class="field-item"><span class="lbl">Wilaya / commune</span> <span>{{ c.wilaya || '—' }}{{ c.commune ? ', ' + c.commune : '' }}</span></div>
              </div>
              <div class="info-card card">
                <h4>Suivi commercial</h4>
                <div class="field-item"><span class="lbl">Statut</span> <span>{{ c.status === 'ACTIVE' ? 'Actif' : 'Inactif' }}</span></div>
                <div class="field-item"><span class="lbl">Source</span> <span>{{ c.source || '—' }}</span></div>
                <div class="field-item"><span class="lbl">NIF</span> <span>{{ c.nif || '—' }}</span></div>
                <div class="field-item"><span class="lbl">NIS</span> <span>{{ c.nis || '—' }}</span></div>
                <div class="field-item"><span class="lbl">Registre de commerce (RC)</span> <span>{{ c.rc || '—' }}</span></div>
                <div class="field-item"><span class="lbl">Dernière modification</span> <span>{{ (c.updated_at || c.created_at) | date: 'dd/MM/yyyy HH:mm' }}</span></div>
                <div class="notes-box">
                  <span class="lbl">Notes</span>
                  <p>{{ c.notes || 'Aucune note.' }}</p>
                </div>
              </div>
            </div>

            <div *ngIf="activeTab() !== 'infos'" class="empty-state">
              <h3>Bientôt disponible</h3>
              <p>Les {{ activeTab() === 'projets' ? 'chantiers' : activeTab() === 'devis' ? 'devis' : 'paiements' }} de ce client apparaîtront ici dès que le module sera relié à l'API.</p>
            </div>
          </div>

          <div class="modal-footer">
            <a routerLink="/quotes" class="btn btn-primary">+ Émettre un devis</a>
            <button class="btn btn-outline" (click)="openEdit(c)">Modifier</button>
            <button class="btn btn-outline" (click)="selectedClient.set(null)">Fermer</button>
          </div>
        </div>
      </div>

      <!-- CREATE / EDIT MODAL -->
      <div *ngIf="showForm()" class="modal-backdrop" (click)="closeForm()">
        <form class="modal-box card" role="dialog" aria-modal="true" (click)="$event.stopPropagation()" (ngSubmit)="save()" novalidate>
          <div class="modal-header">
            <h3>{{ editingId() ? 'Modifier le client' : 'Nouveau client / maître d’ouvrage' }}</h3>
            <button type="button" class="close-btn" (click)="closeForm()" aria-label="Fermer">✕</button>
          </div>

          <div *ngIf="formError()" class="alert alert-danger">{{ formError() }}</div>

          <div class="modal-body">
            <div class="form-row">
              <div class="form-group flex-1">
                <label for="c-type">Type de client *</label>
                <select id="c-type" name="type" [(ngModel)]="form.type">
                  <option value="INDIVIDUAL">Particulier (villa, rénovation)</option>
                  <option value="COMPANY">Entreprise / promoteur immobilier</option>
                </select>
              </div>
              <div class="form-group flex-1">
                <label for="c-name">Nom ou raison sociale *</label>
                <input id="c-name" name="name" type="text" [(ngModel)]="form.name" maxlength="255"
                  [placeholder]="form.type === 'COMPANY' ? 'SARL Atlas Bâtiment' : 'M. Hichem Berrabah'" />
                <span *ngIf="submitted() && !form.name.trim()" class="field-error">Le nom est obligatoire.</span>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group flex-1">
                <label for="c-phone">Téléphone *</label>
                <input id="c-phone" name="phone" type="tel" [(ngModel)]="form.phone" placeholder="0550 12 34 56" autocomplete="tel" />
                <span *ngIf="submitted() && phoneError()" class="field-error">{{ phoneError() }}</span>
              </div>
              <div class="form-group flex-1">
                <label for="c-email">Email</label>
                <input id="c-email" name="email" type="email" [(ngModel)]="form.email" placeholder="client&#64;domaine.dz" />
                <span *ngIf="submitted() && emailError()" class="field-error">{{ emailError() }}</span>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group flex-1">
                <label for="c-wilaya">Wilaya</label>
                <select id="c-wilaya" name="wilaya" [(ngModel)]="form.wilaya">
                  <option *ngFor="let w of wilayas" [value]="w">{{ w }}</option>
                </select>
              </div>
              <div class="form-group flex-1">
                <label for="c-commune">Commune</label>
                <input id="c-commune" name="commune" type="text" [(ngModel)]="form.commune" maxlength="100" placeholder="Chéraga, Hydra, Bir El Djir..." />
              </div>
            </div>

            <div *ngIf="form.type === 'COMPANY'" class="form-row">
              <div class="form-group flex-1">
                <label for="c-nif">NIF</label>
                <input id="c-nif" name="nif" type="text" [(ngModel)]="form.nif" maxlength="50" placeholder="000116001234567" />
              </div>
              <div class="form-group flex-1">
                <label for="c-nis">NIS</label>
                <input id="c-nis" name="nis" type="text" [(ngModel)]="form.nis" maxlength="50" placeholder="000116012345678" />
              </div>
              <div class="form-group flex-1">
                <label for="c-rc">RC</label>
                <input id="c-rc" name="rc" type="text" [(ngModel)]="form.rc" maxlength="50" placeholder="16/00-1234567B19" />
              </div>
            </div>

            <div class="form-group">
              <label for="c-address">Adresse</label>
              <input id="c-address" name="address" type="text" [(ngModel)]="form.address" placeholder="Lotissement, rue, cité..." />
            </div>

            <div class="form-row">
              <div class="form-group flex-1">
                <label for="c-source">Source</label>
                <select id="c-source" name="source" [(ngModel)]="form.source">
                  <option value="">Non précisée</option>
                  <option *ngFor="let s of sources" [value]="s">{{ s }}</option>
                </select>
              </div>
              <div *ngIf="editingId()" class="form-group flex-1">
                <label for="c-status">Statut</label>
                <select id="c-status" name="status" [(ngModel)]="form.status">
                  <option value="ACTIVE">Actif</option>
                  <option value="INACTIVE">Inactif</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label for="c-notes">Notes</label>
              <textarea id="c-notes" name="notes" rows="3" [(ngModel)]="form.notes" placeholder="Préférences, contexte du projet, contact secondaire..."></textarea>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-outline" (click)="closeForm()" [disabled]="saving()">Annuler</button>
            <button type="submit" class="btn btn-primary" [disabled]="saving()">
              <span *ngIf="saving()" class="spinner" aria-hidden="true"></span>
              {{ saving() ? 'Enregistrement...' : editingId() ? 'Enregistrer les modifications' : 'Enregistrer le client' }}
            </button>
          </div>
        </form>
      </div>

      <!-- DELETE CONFIRMATION -->
      <div *ngIf="toDelete() as d" class="modal-backdrop" (click)="toDelete.set(null)">
        <div class="modal-box modal-sm card" role="alertdialog" aria-modal="true" (click)="$event.stopPropagation()">
          <h3>Supprimer ce client ?</h3>
          <p class="confirm-text"><strong>{{ d.name }}</strong> sera retiré de votre répertoire.</p>
          <div *ngIf="formError()" class="alert alert-danger">{{ formError() }}</div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="toDelete.set(null)" [disabled]="saving()">Annuler</button>
            <button class="btn btn-danger" (click)="confirmDelete()" [disabled]="saving()">
              <span *ngIf="saving()" class="spinner" aria-hidden="true"></span>
              Supprimer
            </button>
          </div>
        </div>
      </div>

      <!-- TOAST -->
      <div *ngIf="notice()" class="toast" role="status">{{ notice() }}</div>
    </div>
  `,
  styles: [`
    .clients-container {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
    }
    .page-subtitle {
      font-size: 0.875rem;
      color: var(--text-muted);
    }
    .filters-card {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 14px 20px;
      flex-wrap: wrap;
    }
    .search-input-box {
      flex: 1;
      min-width: 240px;
      input {
        width: 100%;
        padding: 8px 14px;
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        font-size: 0.875rem;
      }
    }
    .filter-group {
      display: flex;
      align-items: center;
      gap: 8px;
      label {
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--text-muted);
      }
      select {
        padding: 6px 12px;
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        font-size: 0.825rem;
      }
    }
    .client-kpi-summary {
      margin-left: auto;
      display: flex;
      gap: 20px;
      font-size: 0.825rem;
    }
    .client-row {
      cursor: pointer;
      &:hover {
        background: var(--bg-main);
      }
    }
    .btp-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.85rem;
      th {
        text-align: left;
        padding: 10px 14px;
        background: var(--bg-main);
        color: var(--text-muted);
        font-weight: 600;
        border-bottom: 1px solid var(--border-color);
      }
      td {
        padding: 12px 14px;
        border-bottom: 1px solid var(--border-color);
      }
    }
    .cell-main {
      font-weight: 600;
    }
    .cell-sub {
      font-size: 0.75rem;
      color: var(--text-muted);
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 3px;
    }
    .type-pill {
      font-size: 0.7rem;
      padding: 2px 6px;
      border-radius: 4px;
      background: var(--surface-muted);
      color: var(--label-color);
      font-weight: 600;
      &.company { background: #e0e7ff; color: #3730a3; }
    }
    .rc-tag {
      font-size: 0.675rem;
      color: #64748b;
    }
    .contact-links {
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 0.75rem;
    }
    .phone-link { color: var(--text-main); }
    .wa-link { color: #16a34a; font-weight: 600; }
    .cell-amount { font-weight: 700; }
    .balance-tag {
      font-size: 0.75rem;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: var(--radius-sm);
      &.has-debt { background: #fee2e2; color: #991b1b; }
      &.cleared { background: #dcfce7; color: #16a34a; }
    }
    .action-buttons {
      display: flex;
      gap: 6px;
    }
    .btn-xs {
      padding: 4px 8px;
      font-size: 0.725rem;
    }
    .modal-backdrop {
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(15, 23, 42, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100;
      padding: 20px;
    }
    .modal-box {
      width: 100%;
      max-width: 520px;
      background: var(--bg-surface);
      &.modal-xl {
        max-width: 960px;
        max-height: 90vh;
        overflow-y: auto;
      }
    }
    .profile-header {
      display: flex;
      align-items: center;
      gap: 16px;
      padding-bottom: 16px;
      border-bottom: 1px solid var(--border-color);
      position: relative;
    }
    .profile-avatar {
      width: 54px;
      height: 54px;
      border-radius: 12px;
      background: var(--surface-muted);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.6rem;
    }
    .profile-title-info {
      flex: 1;
    }
    .title-row {
      display: flex;
      align-items: center;
      gap: 10px;
      h3 { font-size: 1.25rem; margin: 0; }
    }
    .profile-sub {
      font-size: 0.8rem;
      color: var(--text-muted);
      margin-top: 4px;
    }
    .close-btn {
      background: none;
      border: none;
      font-size: 1.3rem;
      cursor: pointer;
    }
    .profile-tabs {
      display: flex;
      gap: 8px;
      border-bottom: 1px solid var(--border-color);
      padding: 10px 0 0;
      overflow-x: auto;
    }
    .tab-btn {
      padding: 8px 12px;
      font-size: 0.8rem;
      font-weight: 600;
      border: none;
      background: none;
      color: var(--text-muted);
      cursor: pointer;
      border-bottom: 2px solid transparent;
      white-space: nowrap;
      &.active {
        color: var(--primary);
        border-bottom-color: var(--primary);
      }
    }
    .tab-body {
      padding: 20px 0;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      @media (max-width: 768px) { grid-template-columns: 1fr; }
    }
    .info-card {
      padding: 16px;
      h4 {
        font-size: 0.95rem;
        margin-bottom: 12px;
        border-bottom: 1px solid var(--border-color);
        padding-bottom: 6px;
      }
    }
    .field-item {
      display: flex;
      justify-content: space-between;
      padding: 6px 0;
      border-bottom: 1px dashed #f1f5f9;
      font-size: 0.825rem;
      .lbl { color: var(--text-muted); }
    }
    .financial-summary-box {
      margin-top: 14px;
      display: flex;
      justify-content: space-between;
      background: var(--bg-main);
      padding: 10px;
      border-radius: var(--radius-md);
    }
    .f-col {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .f-lbl { font-size: 0.7rem; color: var(--text-muted); }
    .f-val { font-size: 0.9rem; font-weight: 700; }
    .docs-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 12px;
    }
    .doc-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
    }
    .doc-icon { font-size: 1.4rem; }
    .doc-info { flex: 1; }
    .doc-title { font-size: 0.85rem; font-weight: 600; }
    .doc-meta { font-size: 0.7rem; color: var(--text-muted); }
    .timeline-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding-left: 10px;
    }
    .timeline-item {
      display: flex;
      gap: 12px;
    }
    .tl-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--primary);
      margin-top: 4px;
    }
    .tl-content { flex: 1; }
    .tl-text { font-size: 0.85rem; }
    .tl-sub { font-size: 0.725rem; color: var(--text-muted); }
    .progress-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .progress-bar {
      flex: 1;
      height: 6px;
      background: var(--border-color);
      border-radius: 3px;
      overflow: hidden;
      min-width: 80px;
    }
    .progress-fill {
      height: 100%;
      background: var(--success);
    }
    .progress-label { font-size: 0.75rem; font-weight: 700; }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 16px;
      border-top: 1px solid var(--border-color);
      padding-top: 14px;
    }
    .form-row { display: flex; gap: 12px; }
    .flex-1 { flex: 1; }
    .kpi-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 12px;
    }
    .kpi {
      padding: 14px 18px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .kpi-label { font-size: 0.75rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi-value { font-family: var(--font-display); font-size: 1.6rem; font-weight: 700; }
    .text-success { color: var(--success); }
    .table-card { padding: 0; overflow: hidden; }
    .table-skeleton { padding: 16px; display: flex; flex-direction: column; gap: 10px; }
    .sk-row { height: 44px; }
    .mail-link { color: var(--text-muted); font-size: 0.72rem; }
    .cell-sub-td { font-size: 0.8rem; color: var(--text-muted); white-space: nowrap; }
    .badge-inactive { background: var(--surface-muted); color: var(--text-muted); }
    .btn-danger-outline:hover:not(:disabled) { background: var(--danger-bg); color: var(--danger); border-color: var(--danger); }
    .profile-avatar { font-family: var(--font-display); font-weight: 700; font-size: 1.1rem; color: var(--primary); background: var(--primary-light); }
    .notes-box {
      margin-top: 12px;
      font-size: 0.825rem;
      .lbl { color: var(--text-muted); display: block; margin-bottom: 4px; }
      p { white-space: pre-wrap; background: var(--bg-main); padding: 10px; border-radius: var(--radius-md); }
    }
    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .modal-box { max-height: 92vh; overflow-y: auto; animation: page-enter 0.2s var(--ease-out) both; }
    .modal-sm { max-width: 420px; }
    .confirm-text { margin-top: 8px; color: var(--text-muted); font-size: 0.9rem; }
    .close-btn { color: var(--text-muted); }
    textarea { resize: vertical; }
    .toast {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 200;
      background: var(--text-main);
      color: var(--bg-surface);
      padding: 12px 18px;
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-lg);
      font-size: 0.875rem;
      font-weight: 600;
      animation: page-enter 0.2s var(--ease-out) both;
    }
    @media (max-width: 640px) {
      .form-row { flex-direction: column; gap: 0; }
      .client-kpi-summary { margin-left: 0; }
    }
  `],
})
export class ClientListComponent implements OnInit {
  private clientService = inject(ClientService);

  readonly wilayas = WILAYAS;
  readonly sources = ['Recommandation', 'Bouche-à-oreille', 'Facebook / Instagram', 'Site web', 'Appel d’offres', 'Visite chantier', 'Autre'];

  clients = signal<Client[]>([]);
  loading = signal<boolean>(true);
  loadError = signal<string | null>(null);

  searchQuery = signal<string>('');
  selectedType = signal<'ALL' | ClientType>('ALL');
  selectedStatus = signal<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  selectedClient = signal<Client | null>(null);
  activeTab = signal<'infos' | 'projets' | 'devis' | 'paiements'>('infos');

  showForm = signal<boolean>(false);
  editingId = signal<string | null>(null);
  submitted = signal<boolean>(false);
  saving = signal<boolean>(false);
  formError = signal<string | null>(null);
  form: ClientForm = EMPTY_FORM();

  toDelete = signal<Client | null>(null);
  notice = signal<string | null>(null);
  private noticeTimer?: ReturnType<typeof setTimeout>;

  filteredClients = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const type = this.selectedType();
    const status = this.selectedStatus();
    const qDigits = q.replace(/\D/g, '');
    return this.clients().filter((c) => {
      if (type !== 'ALL' && c.type !== type) return false;
      if (status !== 'ALL' && c.status !== status) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        (c.wilaya ?? '').toLowerCase().includes(q) ||
        (c.commune ?? '').toLowerCase().includes(q) ||
        (c.nif ?? '').toLowerCase().includes(q) ||
        (c.rc ?? '').toLowerCase().includes(q) ||
        (qDigits.length > 0 && (c.phone ?? '').replace(/\D/g, '').includes(qDigits))
      );
    });
  });

  activeCount = computed(() => this.clients().filter((c) => c.status === 'ACTIVE').length);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.clientService.list().subscribe({
      next: (list) => {
        this.clients.set(list);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loadError.set(ClientService.errorMessage(err, 'Erreur inattendue.'));
        this.loading.set(false);
      },
    });
  }

  countByType(type: ClientType): number {
    return this.clients().filter((c) => c.type === type).length;
  }

  trackById(_: number, c: Client): string {
    return c.id;
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .filter((w) => w.length > 2 || /^[A-Z]/.test(w))
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || name.slice(0, 2).toUpperCase();
  }

  /** 0550 12 34 56 -> https://wa.me/213550123456 (mobile numbers only). */
  whatsappUrl(phone?: string): string | null {
    if (!phone) return null;
    let digits = phone.replace(/\D/g, '');
    if (digits.startsWith('00213')) digits = digits.slice(5);
    else if (digits.startsWith('213')) digits = digits.slice(3);
    else if (digits.startsWith('0')) digits = digits.slice(1);
    return /^[567]\d{8}$/.test(digits) ? `https://wa.me/213${digits}` : null;
  }

  // ── Profile ──
  openProfile(client: Client): void {
    this.selectedClient.set(client);
    this.activeTab.set('infos');
  }

  // ── Create / edit ──
  openCreate(): void {
    this.form = EMPTY_FORM();
    this.editingId.set(null);
    this.openForm();
  }

  openEdit(client: Client): void {
    this.form = {
      type: client.type,
      name: client.name,
      phone: client.phone ?? '',
      email: client.email ?? '',
      address: client.address ?? '',
      wilaya: client.wilaya || '16 - Alger',
      commune: client.commune ?? '',
      notes: client.notes ?? '',
      source: client.source ?? '',
      nif: client.nif ?? '',
      nis: client.nis ?? '',
      rc: client.rc ?? '',
      status: client.status,
    };
    this.editingId.set(client.id);
    this.selectedClient.set(null);
    this.openForm();
  }

  private openForm(): void {
    this.submitted.set(false);
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    if (!this.saving()) this.showForm.set(false);
  }

  phoneError(): string | null {
    const p = this.form.phone.trim();
    if (!p) return 'Le téléphone est obligatoire.';
    return DZ_PHONE.test(p) ? null : 'Numéro algérien invalide (ex : 0550 12 34 56).';
  }

  emailError(): string | null {
    const e = this.form.email.trim();
    return !e || EMAIL.test(e) ? null : 'Adresse email invalide.';
  }

  save(): void {
    this.submitted.set(true);
    if (!this.form.name.trim() || this.phoneError() || this.emailError()) return;

    const payload: ClientPayload = {
      type: this.form.type,
      name: this.form.name.trim(),
      phone: this.form.phone.trim(),
      email: this.form.email.trim(),
      address: this.form.address.trim(),
      wilaya: this.form.wilaya,
      commune: this.form.commune.trim(),
      notes: this.form.notes.trim(),
      source: this.form.source,
      // Fiscal IDs only make sense for companies
      nif: this.form.type === 'COMPANY' ? this.form.nif.trim() : '',
      nis: this.form.type === 'COMPANY' ? this.form.nis.trim() : '',
      rc: this.form.type === 'COMPANY' ? this.form.rc.trim() : '',
    };

    const id = this.editingId();
    const request$ = id
      ? this.clientService.update(id, { ...payload, status: this.form.status })
      : this.clientService.create(payload);

    this.saving.set(true);
    this.formError.set(null);
    request$.subscribe({
      next: (saved) => {
        this.clients.update((list) => (id ? list.map((c) => (c.id === id ? saved : c)) : [saved, ...list]));
        this.saving.set(false);
        this.showForm.set(false);
        this.flash(id ? 'Client modifié.' : 'Client ajouté.');
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.formError.set(ClientService.errorMessage(err, 'Enregistrement impossible.'));
      },
    });
  }

  // ── Delete ──
  askDelete(client: Client): void {
    this.formError.set(null);
    this.toDelete.set(client);
  }

  confirmDelete(): void {
    const client = this.toDelete();
    if (!client) return;
    this.saving.set(true);
    this.clientService.delete(client.id).subscribe({
      next: () => {
        this.clients.update((list) => list.filter((c) => c.id !== client.id));
        this.saving.set(false);
        this.toDelete.set(null);
        this.flash('Client supprimé.');
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.formError.set(ClientService.errorMessage(err, 'Suppression impossible.'));
      },
    });
  }

  private flash(message: string): void {
    this.notice.set(message);
    clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => this.notice.set(null), 3000);
  }
}
