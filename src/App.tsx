import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Beer,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  LogOut,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UserPlus,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { LogoEmblem } from './components/LogoEmblem';
import { MachineModal } from './components/MachineModal';
import { AppMode, Participant, TableSession } from './types';
import { calculateTableSplit, formatCurrency } from './utils/calculator';
import { DEFAULT_SESSION, loadSession, saveSession } from './utils/storage';

export const App: React.FC = () => {
  const [session, setSession] = useState<TableSession>(() => loadSession());

  // Local text state for price so user can type "16,50" smoothly without cursor jumps
  const [priceInput, setPriceInput] = useState<string>(() =>
    session.beerPrice.toFixed(2).replace('.', ',')
  );

  // New participant form state
  const [newName, setNewName] = useState<string>('');
  const [newArrival, setNewArrival] = useState<number>(() =>
    Math.max(1, session.totalBeers || 1)
  );
  const [arrivalManuallyEdited, setArrivalManuallyEdited] = useState<boolean>(false);

  // UI toggles
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [showTimeline, setShowTimeline] = useState<boolean>(false);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [editingFrequent, setEditingFrequent] = useState<boolean>(false);
  const [machineModalOpen, setMachineModalOpen] = useState<boolean>(false);
  const [machineInitialPersonId, setMachineInitialPersonId] = useState<string | null>(
    null
  );

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  // Keep default arrival beer synced with live counter unless user manually edited it
  useEffect(() => {
    if (!arrivalManuallyEdited) {
      setNewArrival(session.mode === 'live' ? Math.max(1, session.totalBeers) : 1);
    }
  }, [session.totalBeers, session.mode, arrivalManuallyEdited]);

  const calculation = useMemo(
    () =>
      calculateTableSplit(
        session.totalBeers,
        session.beerPrice,
        session.includeServiceFee,
        session.participants
      ),
    [session.totalBeers, session.beerPrice, session.includeServiceFee, session.participants]
  );

  const handleModeChange = (mode: AppMode) => {
    setArrivalManuallyEdited(false);
    setSession((prev) => ({ ...prev, mode }));
  };

  const handlePriceChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.,]/g, '');
    setPriceInput(cleaned);
    const normalized = cleaned.replace(',', '.');
    const parsed = parseFloat(normalized);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      setSession((prev) => ({
        ...prev,
        beerPrice: parsed,
      }));
    } else if (cleaned === '') {
      setSession((prev) => ({ ...prev, beerPrice: 0 }));
    }
  };

  const handlePriceBlur = () => {
    setPriceInput(session.beerPrice.toFixed(2).replace('.', ','));
  };

  const incrementBeerLive = () => {
    const now = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setSession((prev) => {
      const nextCount = prev.totalBeers + 1;
      return {
        ...prev,
        totalBeers: nextCount,
        beerHistory: [...prev.beerHistory, { beerNumber: nextCount, timestamp: now }],
      };
    });
  };

  const decrementBeerLive = () => {
    setSession((prev) => {
      if (prev.totalBeers <= 0) return prev;
      const nextCount = prev.totalBeers - 1;
      return {
        ...prev,
        totalBeers: nextCount,
        beerHistory: prev.beerHistory.slice(0, -1),
      };
    });
  };

  const setTotalBeersDirect = (nextValue: number) => {
    const clamped = Math.max(0, Math.min(999, Math.floor(nextValue || 0)));
    setSession((prev) => ({ ...prev, totalBeers: clamped }));
  };

  const toggleServiceFee = () => {
    setSession((prev) => ({ ...prev, includeServiceFee: !prev.includeServiceFee }));
  };

  const addPersonByName = (rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return false;

    const safeArrival = Math.max(1, Math.floor(newArrival || 1));
    const newPerson: Participant = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmed,
      arrivalBeer: safeArrival,
      departureBeer: null,
      extras: [],
      paidOnMachine: false,
    };

    setSession((prev) => {
      const alreadyFrequent = prev.frequentFriends.some(
        (f) => f.toLowerCase() === trimmed.toLowerCase()
      );
      const nextFrequent = alreadyFrequent
        ? prev.frequentFriends
        : [...prev.frequentFriends, trimmed];

      return {
        ...prev,
        totalBeers:
          prev.mode === 'quick' && prev.totalBeers < safeArrival
            ? safeArrival
            : prev.totalBeers,
        participants: [...prev.participants, newPerson],
        frequentFriends: nextFrequent,
      };
    });

    setArrivalManuallyEdited(false);
    return true;
  };

  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addPersonByName(newName)) {
      nameInputRef.current?.focus();
      return;
    }
    setNewName('');
    nameInputRef.current?.focus();
  };

  const removeFrequentFriend = (friendName: string) => {
    setSession((prev) => ({
      ...prev,
      frequentFriends: prev.frequentFriends.filter((f) => f !== friendName),
    }));
  };

  const updateParticipant = (id: string, updater: (p: Participant) => Participant) => {
    setSession((prev) => ({
      ...prev,
      participants: prev.participants.map((p) => (p.id === id ? updater(p) : p)),
    }));
  };

  const handleAddExtra = (participantId: string, label: string, amount: number) => {
    updateParticipant(participantId, (p) => ({
      ...p,
      extras: [
        ...(p.extras ?? []),
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label,
          amount,
        },
      ],
    }));
  };

  const handleRemoveExtra = (participantId: string, extraId: string) => {
    updateParticipant(participantId, (p) => ({
      ...p,
      extras: (p.extras ?? []).filter((ex) => ex.id !== extraId),
    }));
  };

  const togglePaidOnMachine = (id: string) => {
    updateParticipant(id, (p) => ({ ...p, paidOnMachine: !p.paidOnMachine }));
  };

  const removeParticipant = (id: string) => {
    setSession((prev) => ({
      ...prev,
      participants: prev.participants.filter((p) => p.id !== id),
    }));
  };

  const handleResetTable = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3500);
      return;
    }
    const fresh: TableSession = {
      ...DEFAULT_SESSION,
      mode: session.mode,
      beerPrice: session.beerPrice,
      includeServiceFee: session.includeServiceFee,
      frequentFriends: session.frequentFriends,
    };
    setSession(fresh);
    setExpandedIds({});
    setConfirmReset(false);
    setArrivalManuallyEdited(false);
  };

  const loadExampleNight = () => {
    const demoPeople: Participant[] = [
      {
        id: 'demo-1',
        name: 'Pessoa 1',
        arrivalBeer: 1,
        departureBeer: null,
        extras: [],
        paidOnMachine: false,
      },
      {
        id: 'demo-2',
        name: 'Pessoa 2',
        arrivalBeer: 7,
        departureBeer: null,
        extras: [],
        paidOnMachine: false,
      },
      {
        id: 'demo-3',
        name: 'Pessoa 3',
        arrivalBeer: 12,
        departureBeer: null,
        extras: [],
        paidOnMachine: false,
      },
      {
        id: 'demo-4',
        name: 'Pessoa 4',
        arrivalBeer: 18,
        departureBeer: null,
        extras: [],
        paidOnMachine: false,
      },
    ];

    setSession((prev) => ({
      ...prev,
      totalBeers: 30,
      beerPrice: prev.beerPrice > 0 ? prev.beerPrice : 12.0,
      participants: demoPeople,
    }));
  };

  const toggleExpandPerson = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openMachineModal = (personId: string | null = null) => {
    setMachineInitialPersonId(personId);
    setMachineModalOpen(true);
  };

  const lastBeerEntry = session.beerHistory[session.beerHistory.length - 1];
  const activeNamesLower = useMemo(
    () => new Set(session.participants.map((p) => p.name.trim().toLowerCase())),
    [session.participants]
  );
  const feeMultiplier = session.includeServiceFee ? 1.1 : 1;

  return (
    <div className="app-shell">
      {/* Top Bar: Unified o Point & P2 Brand + Modo Maquininha + Nova Noite */}
      <header className="top-bar">
        <LogoEmblem />

        <div className="top-bar-actions">
          <button
            type="button"
            onClick={() => openMachineModal(null)}
            className="btn-machine-top"
            title="Abrir tela limpa com os valores grandes e opção de adicionar pratos/drinks"
          >
            <CreditCard size={15} />
            Modo Maquininha
          </button>

          <button
            type="button"
            onClick={handleResetTable}
            className={`btn-reset ${confirmReset ? 'confirming' : ''}`}
            title="Zerar cervejas e pessoas para começar uma nova noite"
          >
            <RotateCcw size={14} />
            {confirmReset ? 'Confirmar?' : 'Nova Noite'}
          </button>
        </div>
      </header>

      {/* Responsive Workspace Grid: 2 columns on Desktop, 1 column on Mobile */}
      <main className="workspace-grid">
        {/* LEFT COLUMN: Controls, Counter, Add Person, Bill Summary */}
        <div className="col-controls">
          {/* Mode Switcher */}
          <nav className="mode-tabs" aria-label="Modo de uso">
            <button
              type="button"
              className={`mode-tab ${session.mode === 'live' ? 'active' : ''}`}
              onClick={() => handleModeChange('live')}
            >
              <Beer size={17} />
              Mesa ao Vivo
            </button>
            <button
              type="button"
              className={`mode-tab ${session.mode === 'quick' ? 'active' : ''}`}
              onClick={() => handleModeChange('quick')}
            >
              <Calculator size={17} />
              Cálculo Rápido
            </button>
          </nav>

          {/* LIVE MODE HERO: Real-time Bottle Counter */}
          {session.mode === 'live' && (
            <section className="card card-emerald live-counter-box">
              <div className="live-counter-top">
                <span className="beer-badge-status">
                  <span className="pulse-dot" />
                  Contador da Mesa
                </span>
                {lastBeerEntry && session.totalBeers > 0 && (
                  <span className="last-beer-time">
                    Nº {lastBeerEntry.beerNumber} às {lastBeerEntry.timestamp}
                  </span>
                )}
              </div>

              <div className="live-counter-main">
                <div className="live-count-display">
                  <div className="live-count-number num-display">
                    <span>Nº</span>
                    {session.totalBeers}
                  </div>
                  <span className="live-count-caption">
                    {session.totalBeers === 0
                      ? 'Toque em +1 quando descer a primeira'
                      : session.totalBeers === 1
                      ? '1 cerveja aberta na mesa'
                      : `${session.totalBeers} cervejas abertas na mesa`}
                  </span>
                </div>

                <div className="live-counter-actions">
                  <button
                    type="button"
                    className="btn-minus-beer"
                    onClick={decrementBeerLive}
                    disabled={session.totalBeers <= 0}
                    aria-label="Remover última cerveja"
                  >
                    <Minus size={20} />
                  </button>
                  <button
                    type="button"
                    className="btn-plus-beer"
                    onClick={incrementBeerLive}
                  >
                    <Plus size={20} strokeWidth={3} />1 Cerveja
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* SETTINGS CARD: Beer Price, Total Quantity (in Quick Mode), and 10% Service Fee */}
          <section className="card">
            <div className="section-label">
              <span>Dados da Comanda</span>
              <span>{session.includeServiceFee ? 'Com 10%' : 'Sem 10%'}</span>
            </div>

            <div
              className={`settings-grid ${session.mode === 'live' ? 'single-row' : ''}`}
            >
              {session.mode === 'quick' && (
                <div className="field-box">
                  <span className="field-label">Total de Cervejas</span>
                  <div className="qty-control-row">
                    <button
                      type="button"
                      className="stepper-mini"
                      onClick={() => setTotalBeersDirect(session.totalBeers - 1)}
                      aria-label="Diminuir 1 cerveja"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={999}
                      value={session.totalBeers || ''}
                      placeholder="0"
                      onChange={(e) =>
                        setTotalBeersDirect(parseInt(e.target.value, 10) || 0)
                      }
                      className="qty-number-input num-display"
                    />
                    <button
                      type="button"
                      className="stepper-mini"
                      onClick={() => setTotalBeersDirect(session.totalBeers + 1)}
                      aria-label="Aumentar 1 cerveja"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              <div className="field-box">
                <label className="field-label" htmlFor="beer-price-input">
                  <span>Valor da Cerveja</span>
                </label>
                <div className="price-input-wrap">
                  <span className="currency-prefix">R$</span>
                  <input
                    id="beer-price-input"
                    type="text"
                    inputMode="decimal"
                    value={priceInput}
                    onChange={(e) => handlePriceChange(e.target.value)}
                    onBlur={handlePriceBlur}
                    placeholder="12,00"
                    className="clean-input num-display"
                  />
                </div>
              </div>

              <div
                role="switch"
                aria-checked={session.includeServiceFee}
                tabIndex={0}
                onClick={toggleServiceFee}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleServiceFee();
                  }
                }}
                className={`fee-toggle-box ${session.includeServiceFee ? 'enabled' : ''}`}
                style={session.mode === 'quick' ? { gridColumn: '1 / -1' } : undefined}
              >
                <div className="fee-toggle-text">
                  <span className="fee-title">Taxa de 10%</span>
                  <span className="fee-sub">
                    {session.includeServiceFee
                      ? `${formatCurrency(session.beerPrice * 1.1)} por garrafa`
                      : 'Sem taxa de garçom'}
                  </span>
                </div>
                <div className={`switch-pill ${session.includeServiceFee ? 'on' : ''}`}>
                  <div className="switch-thumb" />
                </div>
              </div>
            </div>

            {session.mode === 'quick' && (
              <div className="quick-preset-chips">
                {[10, 15, 20, 25, 30, 40].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="preset-chip num-display"
                    onClick={() => setTotalBeersDirect(preset)}
                  >
                    {preset} cerv.
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* ADD PARTICIPANT CARD + FREQUENT FRIENDS 1-TAP CHIPS */}
          <section className="card">
            <div className="section-label">
              <span>Registrar Amigo na Mesa</span>
              {session.mode === 'live' && session.totalBeers > 0 && (
                <span style={{ color: '#fde047' }}>Atual: Nº {session.totalBeers}</span>
              )}
            </div>

            <form className="add-person-form" onSubmit={handleAddParticipant}>
              <div className="add-row-main">
                <input
                  ref={nameInputRef}
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Digite o nome do amigo..."
                  className="text-input"
                  maxLength={32}
                />

                <div className="arrival-picker">
                  <span className="arrival-picker-label">Chegou Nº</span>
                  <button
                    type="button"
                    className="tiny-step-btn"
                    onClick={() => {
                      setArrivalManuallyEdited(true);
                      setNewArrival((prev) => Math.max(1, prev - 1));
                    }}
                    aria-label="Cerveja anterior"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={999}
                    value={newArrival}
                    onChange={(e) => {
                      setArrivalManuallyEdited(true);
                      setNewArrival(Math.max(1, parseInt(e.target.value, 10) || 1));
                    }}
                    className="arrival-num-input num-display"
                  />
                  <button
                    type="button"
                    className="tiny-step-btn"
                    onClick={() => {
                      setArrivalManuallyEdited(true);
                      setNewArrival((prev) => prev + 1);
                    }}
                    aria-label="Próxima cerveja"
                  >
                    +
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-add-person">
                <UserPlus size={17} />
                {session.mode === 'live'
                  ? `Entrou na Cerveja Nº ${newArrival}`
                  : `Adicionar na Nº ${newArrival}`}
              </button>
            </form>

            {/* Galera Frequente 1-tap bar */}
            {session.frequentFriends.length > 0 && (
              <div className="frequent-friends-block">
                <div className="frequent-header">
                  <span>
                    {editingFrequent
                      ? 'Toque em um nome para excluir dos salvos:'
                      : `Galera frequente (1 toque → Nº ${newArrival}):`}
                  </span>
                  <button
                    type="button"
                    className="btn-manage-frequent"
                    onClick={() => setEditingFrequent((prev) => !prev)}
                  >
                    {editingFrequent ? 'Concluir' : 'Editar lista'}
                  </button>
                </div>

                <div className="frequent-chips-wrap">
                  {session.frequentFriends.map((friend) => {
                    const alreadyIn = activeNamesLower.has(friend.trim().toLowerCase());

                    if (editingFrequent) {
                      return (
                        <button
                          key={friend}
                          type="button"
                          className="friend-chip editing"
                          onClick={() => removeFrequentFriend(friend)}
                          title={`Remover ${friend} da lista frequente`}
                        >
                          <span>{friend}</span>
                          <X size={12} />
                        </button>
                      );
                    }

                    return (
                      <button
                        key={friend}
                        type="button"
                        disabled={alreadyIn}
                        className={`friend-chip ${alreadyIn ? 'in-table' : ''}`}
                        onClick={() => addPersonByName(friend)}
                        title={
                          alreadyIn
                            ? `${friend} já está na mesa`
                            : `Adicionar ${friend} na cerveja Nº ${newArrival}`
                        }
                      >
                        {alreadyIn ? <Check size={12} /> : <Plus size={12} />}
                        <span>{friend}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* BILL SUMMARY CARD */}
          <section className="card summary-card">
            <div className="section-label">
              <span>Fechamento da Mesa</span>
              <span className="num-display">{session.totalBeers} cervejas</span>
            </div>

            <div className="summary-rows">
              <div className="summary-row">
                <span>
                  Cervejas ({session.totalBeers} × {formatCurrency(session.beerPrice)})
                </span>
                <span className="num-display">
                  {formatCurrency(calculation.beersSubtotal)}
                </span>
              </div>

              {calculation.extrasSubtotal > 0 && (
                <div className="summary-row">
                  <span>Pratos, drinks e extras individuais</span>
                  <span className="num-display">
                    {formatCurrency(calculation.extrasSubtotal)}
                  </span>
                </div>
              )}

              {session.includeServiceFee && (
                <div className="summary-row">
                  <span>Taxa de serviço (10%)</span>
                  <span className="num-display">
                    {formatCurrency(calculation.billServiceFee)}
                  </span>
                </div>
              )}

              <div className="summary-row grand-total">
                <span>Total da Comanda</span>
                <span className="grand-val num-display">
                  {formatCurrency(calculation.billGrandTotal)}
                </span>
              </div>

              {calculation.paidOnMachineTotal > 0 && (
                <>
                  <div className="summary-row machine-paid">
                    <span>Já abatido na maquininha</span>
                    <span className="num-display">
                      - {formatCurrency(calculation.paidOnMachineTotal)}
                    </span>
                  </div>
                  <div className="summary-row machine-remaining">
                    <span>Falta pagar na máquina</span>
                    <span className="num-display">
                      {formatCurrency(calculation.remainingOnTableTotal)}
                    </span>
                  </div>
                </>
              )}
            </div>

            {session.participants.length > 0 && (
              <button
                type="button"
                onClick={() => openMachineModal(null)}
                className="btn-open-machine-full"
              >
                <CreditCard size={17} />
                Abrir Modo Maquininha na Tela
              </button>
            )}

            {/* Round-by-round table timeline */}
            {calculation.roundSegments.length > 0 && (
              <>
                <button
                  type="button"
                  className="timeline-toggle"
                  onClick={() => setShowTimeline((prev) => !prev)}
                >
                  <span>
                    Resumo das faixas da noite ({calculation.roundSegments.length}{' '}
                    {calculation.roundSegments.length === 1 ? 'faixa' : 'faixas'})
                  </span>
                  {showTimeline ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {showTimeline && (
                  <div className="timeline-list">
                    {calculation.roundSegments.map((seg) => (
                      <div
                        key={`${seg.startBeer}-${seg.endBeer}`}
                        className="timeline-item"
                      >
                        <div className="timeline-item-top num-display">
                          <span>
                            {seg.startBeer === seg.endBeer
                              ? `Cerveja Nº ${seg.startBeer}`
                              : `Cervejas Nº ${seg.startBeer} à ${seg.endBeer}`}{' '}
                            ({seg.beerCount}x)
                          </span>
                          <span>
                            {formatCurrency(
                              session.includeServiceFee
                                ? seg.costPerPersonWithFee
                                : seg.costPerPersonBase
                            )}{' '}
                            / cada
                          </span>
                        </div>
                        <div className="timeline-item-people">
                          Dividindo ({seg.participantNames.length}):{' '}
                          {seg.participantNames.join(', ')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN: Unassigned Alert & Individual Participant Shares */}
        <div className="col-results">
          {calculation.unassignedBeers.length > 0 &&
            session.participants.length > 0 && (
              <div className="warning-banner" role="alert">
                <AlertTriangle size={18} />
                <div>
                  <strong>
                    {calculation.unassignedBeers.length}{' '}
                    {calculation.unassignedBeers.length === 1
                      ? 'cerveja está'
                      : 'cervejas estão'}{' '}
                    sem ninguém na mesa ({calculation.unassignedRangesLabel}).
                  </strong>{' '}
                  Ajuste o Nº de chegada ou saída para que 100% da comanda seja
                  dividida.
                </div>
              </div>
            )}

          <section className="card">
            <div className="participants-header">
              <div className="section-label" style={{ marginBottom: 0 }}>
                <span>Quanto Cada Um Paga</span>
              </div>
              <div className="participants-header-right">
                <span className="count-pill">
                  {session.participants.length}{' '}
                  {session.participants.length === 1 ? 'pessoa' : 'pessoas'}
                </span>
              </div>
            </div>

            {session.participants.length === 0 ? (
              <div className="empty-table-box">
                <p>
                  Toque nos nomes da <strong>Galera frequente</strong> ou adicione
                  quem chegou na mesa para calcular a divisão exata por garrafa.
                </p>
                <button type="button" className="btn-demo" onClick={loadExampleNight}>
                  <Sparkles
                    size={13}
                    style={{ marginRight: 5, verticalAlign: 'middle' }}
                  />
                  Testar exemplo (30 cervejas com chegadas diferentes)
                </button>
              </div>
            ) : (
              <div className="participants-list">
                {calculation.participantResults.map((item) => {
                  const { participant } = item;
                  const isExpanded = !!expandedIds[participant.id];
                  const leftEarly = participant.departureBeer !== null;
                  const hasDetails =
                    item.segments.length > 0 || participant.extras.length > 0;

                  return (
                    <div
                      key={participant.id}
                      className={`person-card ${
                        participant.paidOnMachine ? 'is-paid' : ''
                      }`}
                    >
                      <div className="person-top-row">
                        <div className="person-identity">
                          <div className="person-name-line">
                            <span className="person-name">{participant.name}</span>
                            <span
                              className="num-display"
                              style={{
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                color: '#fde047',
                                background: 'rgba(245, 158, 11, 0.14)',
                                border: '1px solid rgba(245, 158, 11, 0.3)',
                                padding: '1px 7px',
                                borderRadius: '6px',
                              }}
                            >
                              {leftEarly
                                ? `Nº ${participant.arrivalBeer} → Nº ${participant.departureBeer}`
                                : `Nº ${participant.arrivalBeer}`}
                            </span>
                            {leftEarly && (
                              <span className="badge-left-early">Saiu antes</span>
                            )}
                            {participant.extras.length > 0 && (
                              <span className="badge-extra-count">
                                +{formatCurrency(item.extrasSubtotalBase * feeMultiplier)}{' '}
                                extra
                              </span>
                            )}
                            {participant.paidOnMachine && (
                              <span className="badge-paid">Pago</span>
                            )}
                          </div>
                          <span className="person-meta">
                            {session.totalBeers === 0 ? (
                              'Aguardando a 1ª cerveja'
                            ) : item.beersPresent === 0 ? (
                              `Entra a partir da Nº ${participant.arrivalBeer}`
                            ) : (
                              <>
                                Estava em <strong>{item.beersPresent}</strong> cerv. •
                                Equiv.{' '}
                                <strong>
                                  {item.equivalentBottles.toLocaleString('pt-BR', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </strong>{' '}
                                garrafas
                              </>
                            )}
                          </span>
                        </div>

                        <div className="person-amount-col">
                          <div className="person-total-value num-display">
                            {formatCurrency(item.totalToPay)}
                          </div>
                          {session.includeServiceFee && item.subtotalBase > 0 && (
                            <div className="person-fee-caption num-display">
                              Sem 10%: {formatCurrency(item.subtotalBase)}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Arrival & Early Exit Stepper Controls */}
                      <div className="person-range-bar">
                        <div className="range-controls-group">
                          <div className="mini-badge-stepper">
                            <span className="tag-text">Chegou:</span>
                            <button
                              type="button"
                              className="tiny-step-btn"
                              disabled={participant.arrivalBeer <= 1}
                              onClick={() =>
                                updateParticipant(participant.id, (p) => ({
                                  ...p,
                                  arrivalBeer: Math.max(1, p.arrivalBeer - 1),
                                }))
                              }
                            >
                              -
                            </button>
                            <span className="num-val num-display">
                              Nº {participant.arrivalBeer}
                            </span>
                            <button
                              type="button"
                              className="tiny-step-btn"
                              onClick={() =>
                                updateParticipant(participant.id, (p) => {
                                  const nextArr = p.arrivalBeer + 1;
                                  const fixedDep =
                                    p.departureBeer !== null &&
                                    p.departureBeer < nextArr
                                      ? nextArr
                                      : p.departureBeer;
                                  return {
                                    ...p,
                                    arrivalBeer: nextArr,
                                    departureBeer: fixedDep,
                                  };
                                })
                              }
                            >
                              +
                            </button>
                          </div>

                          {participant.departureBeer === null ? (
                            <button
                              type="button"
                              className="btn-early-exit"
                              onClick={() =>
                                updateParticipant(participant.id, (p) => ({
                                  ...p,
                                  departureBeer: Math.max(
                                    p.arrivalBeer,
                                    session.totalBeers || p.arrivalBeer
                                  ),
                                }))
                              }
                            >
                              <LogOut
                                size={12}
                                style={{ marginRight: 4, verticalAlign: 'middle' }}
                              />
                              {session.mode === 'live' ? 'Saiu agora' : 'Saiu antes?'}
                            </button>
                          ) : (
                            <div className="mini-badge-stepper">
                              <span className="tag-text">Saiu:</span>
                              <button
                                type="button"
                                className="tiny-step-btn"
                                disabled={
                                  participant.departureBeer <= participant.arrivalBeer
                                }
                                onClick={() =>
                                  updateParticipant(participant.id, (p) => ({
                                    ...p,
                                    departureBeer: Math.max(
                                      p.arrivalBeer,
                                      (p.departureBeer ?? p.arrivalBeer) - 1
                                    ),
                                  }))
                                }
                              >
                                -
                              </button>
                              <span className="num-val num-display">
                                Nº {participant.departureBeer}
                              </span>
                              <button
                                type="button"
                                className="tiny-step-btn"
                                onClick={() =>
                                  updateParticipant(participant.id, (p) => ({
                                    ...p,
                                    departureBeer:
                                      (p.departureBeer ?? p.arrivalBeer) + 1,
                                  }))
                                }
                              >
                                +
                              </button>
                              <button
                                type="button"
                                className="btn-clear-exit"
                                title="Ficou até o final"
                                onClick={() =>
                                  updateParticipant(participant.id, (p) => ({
                                    ...p,
                                    departureBeer: null,
                                  }))
                                }
                              >
                                <X size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Card Footer: Paid toggle, Prato/Drink shortcut, Math details, Remove */}
                      <div className="person-card-footer">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <button
                            type="button"
                            className={`btn-ghost-action paid-toggle ${
                              participant.paidOnMachine ? 'active' : ''
                            }`}
                            onClick={() => togglePaidOnMachine(participant.id)}
                          >
                            <CheckCircle2 size={14} />
                            {participant.paidOnMachine ? 'Pago' : 'Marcar pago'}
                          </button>

                          <button
                            type="button"
                            className="btn-ghost-action extra-link"
                            onClick={() => openMachineModal(participant.id)}
                          >
                            <UtensilsCrossed size={13} />
                            + Prato/Drink
                          </button>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                          }}
                        >
                          {hasDetails && (
                            <button
                              type="button"
                              className="btn-ghost-action"
                              onClick={() => toggleExpandPerson(participant.id)}
                            >
                              {isExpanded ? 'Ocultar' : 'Ver cálculo'}
                              {isExpanded ? (
                                <ChevronUp size={14} />
                              ) : (
                                <ChevronDown size={14} />
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            className="btn-ghost-action delete"
                            onClick={() => removeParticipant(participant.id)}
                            aria-label={`Remover ${participant.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Step-by-step range breakdown + extras for transparency at the bar */}
                      {isExpanded && hasDetails && (
                        <div className="segments-breakdown">
                          {item.segments.map((seg) => (
                            <div
                              key={`${seg.startBeer}-${seg.endBeer}`}
                              className="segment-line"
                            >
                              <span>
                                {seg.startBeer === seg.endBeer
                                  ? `Cerveja Nº ${seg.startBeer}`
                                  : `Nº ${seg.startBeer} à ${seg.endBeer}`}{' '}
                                ({seg.beerCount} cerv.{' '}
                                {seg.splitAmong === 1
                                  ? '• sozinho'
                                  : `• ÷ ${seg.splitAmong} pessoas`}
                                )
                              </span>
                              <strong className="num-display">
                                {formatCurrency(
                                  session.includeServiceFee
                                    ? seg.subtotalWithFee
                                    : seg.subtotalBase
                                )}
                              </strong>
                            </div>
                          ))}
                          {participant.extras.map((ex) => (
                            <div key={ex.id} className="segment-line extra-row">
                              <span>+ {ex.label} (individual)</span>
                              <strong className="num-display">
                                {formatCurrency(ex.amount * feeMultiplier)}
                              </strong>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Full-Screen Modo Maquininha Overlay */}
      <MachineModal
        isOpen={machineModalOpen}
        onClose={() => {
          setMachineModalOpen(false);
          setMachineInitialPersonId(null);
        }}
        totalBeers={session.totalBeers}
        beerPrice={session.beerPrice}
        includeServiceFee={session.includeServiceFee}
        onToggleServiceFee={toggleServiceFee}
        calculation={calculation}
        onTogglePaid={togglePaidOnMachine}
        onAddExtra={handleAddExtra}
        onRemoveExtra={handleRemoveExtra}
        initialSelectedPersonId={machineInitialPersonId}
      />
    </div>
  );
};

export default App;
