"""WEB-M1 QA-only finite model. No application, external I/O, or credentials."""
from dataclasses import dataclass, field

SURFACES = {
    'HTTP': ('read', 'write'),
    'Realtime': ('subscribe', 'deliver'),
    'Socket.IO': ('reconnect', 'action', 'deliver'),
}


@dataclass(frozen=True)
class Session:
    """Symbolic authority-issued session, not a token."""
    owner: str
    generation: int
    mode: str = 'normal'


@dataclass
class SyntheticService:
    """Independent fake effect journal; exact-generation revocation by design."""
    changed: set = field(default_factory=set)
    ended: set = field(default_factory=set)
    revoked_through: dict = field(default_factory=lambda: {'A': 0, 'B': 0})
    issued: dict = field(default_factory=lambda: {'A': 1, 'B': 1})
    counts: dict = field(default_factory=lambda: {
        'change_dispatch': 0, 'change_effect': 0, 'end_dispatch': 0, 'end_effect': 0,
    })

    def change(self, key, mode):
        self.counts['change_dispatch'] += 1
        if mode == 'unobserved':
            return False  # Outcome unavailable to coordinator, no modeled effect.
        if key not in self.changed:
            self.changed.add(key)
            self.counts['change_effect'] += 1
        return mode == 'observed'

    def end(self, owner, key, through, lost):
        self.counts['end_dispatch'] += 1
        if key not in self.ended:
            self.ended.add(key)
            self.revoked_through[owner] = max(self.revoked_through[owner], through)
            self.counts['end_effect'] += 1
        return not lost


@dataclass
class Coordinator:
    service: SyntheticService
    journal: dict = field(default_factory=dict)
    unavailable: set = field(default_factory=set)  # per owner and surface
    acknowledgements: list = field(default_factory=list)  # ephemeral; discarded on restart

    def begin(self, owner):
        active = self.journal.get(owner)
        generation = self.service.issued[owner]
        if active and (not active['notice'] or generation <= active['generation']):
            return active['generation']
        self.journal[owner] = {
            'generation': generation, 'pwd': 'not_sent', 'end_ack': False,
            'applied': [], 'confirmed': [], 'barrier': False, 'notice': False,
        }
        return generation

    def current(self, owner, generation):
        record = self.journal.get(owner)
        if record and record['generation'] == generation:
            return record
        return None

    def change(self, owner, generation, mode):
        record = self.current(owner, generation)
        if not record or record['pwd'] != 'not_sent':
            return False
        # Persist the "uncertain if interrupted" state before attempting the effect.
        record['pwd'] = 'unknown'
        if self.service.change((owner, generation), mode):
            record['pwd'] = 'changed'
        return True

    def reconcile_change(self, owner, generation):
        record = self.current(owner, generation)
        if one_is_unknown(record) and (owner, generation) in self.service.changed:
            record['pwd'] = 'changed'
            return True
        return False

    def request_end(self, owner, generation, lost=False):
        record = self.current(owner, generation)
        if not record or record['pwd'] != 'changed' or record['end_ack']:
            return False
        if self.service.end(owner, (owner, generation), generation, lost):
            self.acknowledgements.append((owner, generation))
        return True

    def receive_end(self, owner, generation):
        record = self.current(owner, generation)
        if (not record or record['pwd'] != 'changed' or record['end_ack']
                or (owner, generation) not in self.service.ended):
            return False
        record['end_ack'] = True
        return True

    def apply_fence(self, owner, generation, surface):
        record = self.current(owner, generation)
        if (not record or (owner, surface) in self.unavailable
                or record['pwd'] != 'changed' or surface in record['applied']):
            return False
        record['applied'].append(surface)
        return True

    def confirm_fence(self, owner, generation, surface):
        record = self.current(owner, generation)
        if (not record or (owner, surface) in self.unavailable
                or surface not in record['applied'] or surface in record['confirmed']):
            return False
        record['confirmed'].append(surface)
        return True

    def publish_barrier(self, owner, generation):
        record = self.current(owner, generation)
        if (not record or record['pwd'] != 'changed' or not record['end_ack']
                or record['barrier'] or set(record['confirmed']) != set(SURFACES)
                or any((owner, surface) in self.unavailable for surface in SURFACES)):
            return False
        record['barrier'] = True
        return True

    def complete(self, owner, generation):
        record = self.current(owner, generation)
        if not record or record['pwd'] != 'changed' or not record['barrier'] or record['notice']:
            return False
        if any((owner, surface) in self.unavailable for surface in SURFACES):
            return False
        record['notice'] = True
        return True

    def open_fresh_session(self, owner):
        record = self.journal.get(owner)
        if record and not record['notice']:
            return None
        self.service.issued[owner] += 1
        return Session(owner, self.service.issued[owner])

    def allow(self, actor, owner, surface, operation):
        if operation not in SURFACES[surface] or actor.owner != owner:
            return 'deny-scope'
        if actor.mode != 'normal':
            return 'deny-recovery-context'
        if (owner, surface) in self.unavailable:
            return 'deny-unverified'
        record = self.journal.get(owner)
        if record and (not record['notice'] or actor.generation <= record['generation']):
            return 'deny-fenced'
        if actor.generation <= self.service.revoked_through[owner]:
            return 'deny-revoked'
        return 'allow'


def one_is_unknown(record):
    return record is not None and record['pwd'] == 'unknown'
