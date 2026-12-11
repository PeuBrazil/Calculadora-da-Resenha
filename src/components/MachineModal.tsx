import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  CreditCard,
  Plus,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ParticipantCalculation, TableCalculationResult } from '../types';
import { formatCurrency } from '../utils/calculator';

interface MachineModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalBeers: number;
  beerPrice: number;
  includeServiceFee: boolean;
  onToggleServiceFee: () => void;
  calculation: TableCalculationResult;
  onTogglePaid: (participantId: string) => void;
  onAddExtra: (participantId: string, label: string, amount: number) => void;
  onRemoveExtra: (participantId: string, extraId: string) => void;
  initialSelectedPersonId?: string | null;
}

const QUICK_LABELS = ['Prato', 'Porção', 'Drink', 'Espeto', 'Refri/Água'];

export const MachineModal: React.FC<MachineModalProps> = ({
  isOpen,
  onClose,
  totalBeers,
  beerPrice,
  includeServiceFee,
  onToggleServiceFee,
  calculation,
  onTogglePaid,
  onAddExtra,
  onRemoveExtra,
  initialSelectedPersonId = null,
}) => {
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(
    initialSelectedPersonId
  );
  const [extraAmountStr, setExtraAmountStr] = useState<string>('');
  const [extraLabel, setExtraLabel] = useState<string>('');

  const amountInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen && initialSelectedPersonId) {
      setSelectedPersonId(initialSelectedPersonId);
    } else if (!isOpen) {
      setSelectedPersonId(null);
    }
  }, [isOpen, initialSelectedPersonId]);

  useEffect(() => {
    if (selectedPersonId) {
      setExtraAmountStr('');
      setExtraLabel('');
      setTimeout(() => amountInputRef.current?.focus(), 40);
    }
  }, [selectedPersonId]);

  if (!isOpen) return null;

  const totalPeople = calculation.participantResults.length;
  const paidCount = calculation.participantResults.filter(
    (r) => r.participant.paidOnMachine
  ).length;

  const selectedItem: ParticipantCalculation | undefined = selectedPersonId
    ? calculation.participantResults.find(
        (r) => r.participant.id === selectedPersonId
      )
    : undefined;

  const feeMultiplier = includeServiceFee ? 1.1 : 1;

  const handleExtraSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    const cleaned = extraAmountStr.replace(/[^0-9.,]/g, '').replace(',', '.');
    const parsed = parseFloat(cleaned);
    if (Number.isNaN(parsed) || parsed <= 0) {
      amountInputRef.current?.focus();
      return;
    }

    onAddExtra(
      selectedItem.participant.id,
      extraLabel.trim() || 'Consumo extra',
      parsed
    );
    setExtraAmountStr('');
    setExtraLabel('');
    amountInputRef.current?.focus();
  };

  return (
    <div className="machine-overlay" role="dialog" aria-modal="true">
      <div className="machine-container">
        {/* Header */}
        <div className="machine-header">
          <div className="machine-title-group">
            <div className="machine-icon-badge">
              <CreditCard size={20} />
            </div>
            <div>
              <h2 className="machine-title">
                Modo Maquininha • <span>o Point &amp; P2</span>
              </h2>
              <p className="machine-subtitle">
                Clique em qualquer pessoa para somar prato/drink, ou marque{' '}
                <strong>Pago</strong> ao passar na máquina ({totalBeers} cerv. ×{' '}
                {formatCurrency(beerPrice)})
              </p>
            </div>
          </div>

          <div className="machine-header-actions">
            <button
              type="button"
              onClick={onToggleServiceFee}
              className={`machine-fee-pill ${includeServiceFee ? 'on' : ''}`}
            >
              {includeServiceFee ? 'Com 10% incluso' : 'Sem 10%'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="machine-close-btn"
              aria-label="Fechar Modo Maquininha"
            >
              <X size={20} />
              <span>Voltar</span>
            </button>
          </div>
        </div>

        {/* Live Totals Scoreboard */}
        <div className="machine-scoreboard">
          <div className="score-box">
            <span className="score-label">Total da Comanda</span>
            <strong className="score-value num-display">
              {formatCurrency(calculation.billGrandTotal)}
            </strong>
          </div>

          <div className="score-box paid">
            <span className="score-label">
              Já Passou ({paidCount}/{totalPeople})
            </span>
            <strong className="score-value num-display">
              {formatCurrency(calculation.paidOnMachineTotal)}
            </strong>
          </div>

          <div className="score-box remaining">
            <span className="score-label">Falta Passar na Máquina</span>
            <strong className="score-value highlight num-display">
              {formatCurrency(calculation.remainingOnTableTotal)}
            </strong>
          </div>
        </div>

        {/* Big Person Tiles: Click card to add Extras (food/drinks), Click bottom button to mark Paid */}
        {totalPeople === 0 ? (
          <div className="empty-table-box" style={{ marginTop: 16 }}>
            <p>Nenhuma pessoa registrada na mesa ainda.</p>
          </div>
        ) : (
          <div className="machine-cards-grid">
            {calculation.participantResults.map((item) => {
              const { participant } = item;
              const isPaid = participant.paidOnMachine;
              const endNum =
                participant.departureBeer !== null
                  ? participant.departureBeer
                  : totalBeers;
              const extrasWithFee = item.extrasSubtotalBase * feeMultiplier;
              const beersWithFee = item.beerSubtotalBase * feeMultiplier;

              return (
                <div
                  key={participant.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedPersonId(participant.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedPersonId(participant.id);
                    }
                  }}
                  className={`machine-person-tile ${isPaid ? 'paid' : ''}`}
                >
                  <div className="tile-top">
                    <span className="tile-name">{participant.name}</span>
                    <span className="tile-add-extra-pill">
                      <Plus size={13} />
                      Prato / Drink
                    </span>
                  </div>

                  <div className="tile-amount num-display">
                    {formatCurrency(item.totalToPay)}
                  </div>

                  {participant.extras.length > 0 && (
                    <div className="tile-extras-breakdown">
                      <span className="num-display">
                        Cerv.: {formatCurrency(beersWithFee)} + Extras:{' '}
                        <strong>{formatCurrency(extrasWithFee)}</strong>
                      </span>
                      <div className="tile-extra-tags">
                        {participant.extras.map((ex) => (
                          <span key={ex.id} className="tile-extra-tag">
                            {ex.label}: {formatCurrency(ex.amount * feeMultiplier)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="tile-footer">
                    <span className="num-display">
                      Nº {participant.arrivalBeer} → Nº{' '}
                      {Math.max(participant.arrivalBeer, endNum)}
                    </span>
                    <span>
                      {item.beersPresent} cerv. (
                      {item.equivalentBottles.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      garrafas)
                    </span>
                  </div>

                  <button
                    type="button"
                    className={`tile-pay-btn ${isPaid ? 'paid' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePaid(participant.id);
                    }}
                  >
                    {isPaid ? (
                      <>
                        <CheckCircle2 size={17} />
                        PAGO NA MÁQUINA
                      </>
                    ) : (
                      <>
                        <Circle size={17} />
                        Marcar Pago na Máquina
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sub-modal when clicking a user to add/remove Food, Drinks, or Extra Values */}
      {selectedItem && (
        <div
          className="extra-modal-backdrop"
          onClick={() => setSelectedPersonId(null)}
        >
          <div
            className="extra-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="extra-modal-header">
              <div className="extra-modal-title-wrap">
                <UtensilsCrossed size={18} className="gold-icon" />
                <div>
                  <h3>Consumo Extra • {selectedItem.participant.name}</h3>
                  <p>
                    Total atual:{' '}
                    <strong className="num-display" style={{ color: '#fde047' }}>
                      {formatCurrency(selectedItem.totalToPay)}
                    </strong>{' '}
                    ({includeServiceFee ? 'com 10%' : 'sem 10%'})
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="extra-close-icon"
                onClick={() => setSelectedPersonId(null)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form className="extra-form" onSubmit={handleExtraSubmit}>
              <div className="extra-inputs-row">
                <div className="field-box">
                  <label className="field-label" htmlFor="extra-val-input">
                    Valor no cardápio
                  </label>
                  <div className="price-input-wrap">
                    <span className="currency-prefix">R$</span>
                    <input
                      ref={amountInputRef}
                      id="extra-val-input"
                      type="text"
                      inputMode="decimal"
                      value={extraAmountStr}
                      onChange={(e) =>
                        setExtraAmountStr(e.target.value.replace(/[^0-9.,]/g, ''))
                      }
                      placeholder="25,00"
                      className="clean-input num-display"
                    />
                  </div>
                </div>

                <div className="field-box">
                  <label className="field-label" htmlFor="extra-desc-input">
                    O que foi? (opcional)
                  </label>
                  <input
                    id="extra-desc-input"
                    type="text"
                    value={extraLabel}
                    onChange={(e) => setExtraLabel(e.target.value)}
                    placeholder="Ex: Prato, Caipirinha..."
                    className="extra-text-clean"
                    maxLength={28}
                  />
                </div>
              </div>

              <div className="quick-preset-chips" style={{ marginTop: 2 }}>
                {QUICK_LABELS.map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    className={`preset-chip ${extraLabel === lbl ? 'selected' : ''}`}
                    onClick={() => setExtraLabel(lbl)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <p className="extra-fee-hint">
                {includeServiceFee
                  ? 'Os 10% do garçom são aplicados automaticamente sobre o valor do cardápio.'
                  : 'Taxa de 10% desligada — será somado o valor exato digitado.'}
              </p>

              <button type="submit" className="btn-add-person">
                <Plus size={17} />
                Somar na conta de {selectedItem.participant.name}
              </button>
            </form>

            {selectedItem.participant.extras.length > 0 && (
              <div className="extra-existing-list">
                <span className="extra-list-title">Itens extras lançados:</span>
                {selectedItem.participant.extras.map((ex) => (
                  <div key={ex.id} className="extra-item-row">
                    <div>
                      <strong>{ex.label}</strong>
                      <span className="extra-item-sub num-display">
                        Cardápio: {formatCurrency(ex.amount)}
                        {includeServiceFee &&
                          ` → c/ 10%: ${formatCurrency(ex.amount * 1.1)}`}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="extra-remove-btn"
                      onClick={() =>
                        onRemoveExtra(selectedItem.participant.id, ex.id)
                      }
                      aria-label={`Remover ${ex.label}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
