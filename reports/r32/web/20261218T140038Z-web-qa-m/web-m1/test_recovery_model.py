"""Run as a script: only labels, synthetic status and counters leave the model."""
import json
from recovery_model import Coordinator, Session, SyntheticService, SURFACES


def expect(value, expected=True):
    if value != expected:
        raise AssertionError(f'expected {expected!r}, observed {value!r}')


def session_permissions(controller, actor, target):
    return {
        surface: {action: controller.allow(actor, target, surface, action) for action in actions}
        for surface, actions in SURFACES.items()
    }


def expect_permissions(controller, actor, target, default, **overrides):
    observed = session_permissions(controller, actor, target)
    for surface, actions in observed.items():
        for action in actions:
            expect(actions[action], overrides.get(surface, default))
    return observed


def snapshot(controller, phase, fresh=None, cross=False):
    record = controller.journal.get('A', {})
    return {
        'phase': phase,
        'password_result': {
            'not_sent': 'not-sent', 'unknown': 'uncertain', 'changed': 'confirmed',
        }.get(record.get('pwd'), 'not-started'),
        'logout_ack_received': record.get('end_ack', False),
        'barrier_published': record.get('barrier', False),
        'completion_notice': record.get('notice', False),
        'surface_confirmations': {
            surface: surface in record.get('confirmed', []) for surface in SURFACES
        },
        'A_old': session_permissions(controller, Session('A', 1), 'A'),
        'A_fresh': session_permissions(controller, fresh, 'A') if fresh else None,
        'A_recovery_context': session_permissions(controller, Session('A', 1, 'recovery'), 'A'),
        'B': session_permissions(controller, Session('B', 1), 'B'),
        'B_to_A': session_permissions(controller, Session('B', 1), 'A') if cross else None,
        'counts': controller.service.counts.copy(),
    }


def hold(controller, generation):
    expect(controller.complete('A', generation), False)
    expect(controller.open_fresh_session('A'), None)
    expect(controller.journal['A']['barrier'], False)


def confirms(controller, generation, selected=None):
    for surface in selected or SURFACES:
        expect(controller.apply_fence('A', generation, surface))
        expect(controller.confirm_fence('A', generation, surface))


def acknowledge(controller, generation):
    owner, serial = controller.acknowledgements.pop()
    expect((owner, serial), ('A', generation))
    expect(controller.receive_end(owner, serial))


def finish(controller, generation, between=None):
    expect(controller.publish_barrier('A', generation))
    expect(controller.journal['A']['pwd'], 'changed')
    expect(controller.journal['A']['notice'], False)
    if between is not None:
        between.append(snapshot(controller, 'barrier-before-notice'))
    expect(controller.complete('A', generation))
    expect(controller.complete('A', generation), False)
    session = controller.open_fresh_session('A')
    expect(session == Session('A', 2))
    expect_permissions(controller, Session('A', 1), 'A', 'deny-fenced')
    expect_permissions(controller, session, 'A', 'allow')
    expect_permissions(controller, Session('A', 1, 'recovery'), 'A', 'deny-recovery-context')
    return session


def restart(controller):
    # The new process model receives only serialized persisted data and the
    # independently running assumed fake effect authority, not the volatile queue.
    return Coordinator(controller.service, json.loads(json.dumps(controller.journal)))


def case_l01():
    m = Coordinator(SyntheticService())
    expect_permissions(m, Session('A', 1), 'A', 'allow')
    rows = [snapshot(m, 'before')]
    op = m.begin('A')
    expect(m.change('A', op, 'observed'))
    expect(m.request_end('A', op, lost=True))
    expect(m.acknowledgements, [])
    expect(m.service.counts, {
        'change_dispatch': 1, 'change_effect': 1, 'end_dispatch': 1, 'end_effect': 1,
    })
    confirms(m, op)
    expect(m.publish_barrier('A', op), False)
    hold(m, op)
    expect_permissions(m, Session('A', 1), 'A', 'deny-fenced')
    rows.append(snapshot(m, 'end-response-lost'))
    expect(m.change('A', op, 'observed'), False)
    expect(m.request_end('A', op))
    acknowledge(m, op)
    rows.append(snapshot(m, 'end-ack-before-barrier'))
    fresh = finish(m, op, rows)
    expect(m.request_end('A', op), False)
    expect(m.receive_end('A', op), False)
    expect(m.change('A', op, 'observed'), False)
    expect(m.confirm_fence('A', op, 'HTTP'), False)
    expect(m.service.revoked_through['A'], 1)
    expect(m.service.counts, {
        'change_dispatch': 1, 'change_effect': 1, 'end_dispatch': 2, 'end_effect': 1,
    })
    expect_permissions(m, fresh, 'A', 'allow')
    rows.append(snapshot(m, 'late-duplicate-ignored-after-fresh-login', fresh))
    return rows


def case_l02(lost_after_commit):
    m = Coordinator(SyntheticService())
    rows = [snapshot(m, 'before')]
    op = m.begin('A')
    expect(m.change('A', op, 'lost' if lost_after_commit else 'unobserved'))
    hold(m, op)
    rows.append(snapshot(m, 'password-result-unobserved'))
    m = restart(m)
    expect(m.journal['A']['pwd'], 'unknown')
    expect(m.acknowledgements, [])
    expect(m.change('A', op, 'observed'), False)
    expect(m.request_end('A', op), False)
    expect(m.publish_barrier('A', op), False)
    expect_permissions(m, Session('A', 1), 'A', 'deny-fenced')
    rows.append(snapshot(m, 'restored-journal-still-unresolved'))
    expect(m.reconcile_change('A', op), lost_after_commit)
    if lost_after_commit:
        expect(m.request_end('A', op))
        acknowledge(m, op)
        confirms(m, op)
        fresh = finish(m, op)
        rows.append(snapshot(m, 'same-effect-reconciled-and-closed', fresh))
    else:
        hold(m, op)
        expect(m.request_end('A', op), False)
        rows.append(snapshot(m, 'no-authoritative-proof-remains-held'))
    expected_count = int(lost_after_commit)
    expect(m.service.counts, {
        'change_dispatch': 1, 'change_effect': expected_count,
        'end_dispatch': expected_count, 'end_effect': expected_count,
    })
    return rows


def case_l09():
    m = Coordinator(SyntheticService())
    rows = [snapshot(m, 'before')]
    op = m.begin('A')
    expect(m.change('A', op, 'observed'))
    expect(m.request_end('A', op))
    acknowledge(m, op)
    confirms(m, op, ('HTTP', 'Socket.IO'))
    m.unavailable.add(('A', 'Realtime'))
    expect(m.apply_fence('A', op, 'Realtime'), False)
    expect(m.confirm_fence('A', op, 'Realtime'), False)
    expect(m.publish_barrier('A', op), False)
    hold(m, op)
    expect_permissions(m, Session('A', 1), 'A', 'deny-fenced', Realtime='deny-unverified')
    rows.append(snapshot(m, 'ack-but-realtime-unverified'))
    m.unavailable.clear()
    expect(m.apply_fence('A', op, 'Realtime'))
    expect(m.confirm_fence('A', op - 1, 'Realtime'), False)
    expect(m.confirm_fence('A', op, 'HTTP'), False)
    expect(m.publish_barrier('A', op), False)
    rows.append(snapshot(m, 'service-up-but-no-current-confirmation'))
    expect(m.confirm_fence('A', op, 'Realtime'))
    expect(m.confirm_fence('A', op, 'Realtime'), False)
    fresh = finish(m, op)
    expect(m.receive_end('A', op - 1), False)
    expect(m.request_end('A', op - 1), False)
    expect(m.publish_barrier('A', op - 1), False)
    expect_permissions(m, fresh, 'A', 'allow')
    expect(m.service.counts, {
        'change_dispatch': 1, 'change_effect': 1, 'end_dispatch': 1, 'end_effect': 1,
    })
    rows.append(snapshot(m, 'current-confirmation-closed-with-fresh-login', fresh))
    return rows


def case_l10():
    m = Coordinator(SyntheticService())
    b = Session('B', 1)
    expect_permissions(m, b, 'B', 'allow')
    expect_permissions(m, b, 'A', 'deny-scope')
    rows = [snapshot(m, 'before', cross=True)]
    op = m.begin('A')
    expect(m.change('A', op, 'observed'))
    expect(m.request_end('A', op))
    acknowledge(m, op)
    confirms(m, op, ('HTTP', 'Socket.IO'))
    m.unavailable.add(('A', 'Realtime'))
    expect(m.receive_end('B', op), False)
    expect(m.confirm_fence('B', op, 'HTTP'), False)
    expect_permissions(m, b, 'B', 'allow')
    expect_permissions(m, b, 'A', 'deny-scope')
    rows.append(snapshot(m, 'A-held-B-normal', cross=True))
    m.unavailable.clear()
    confirms(m, op, ('Realtime',))
    fresh = finish(m, op)
    expect_permissions(m, b, 'B', 'allow')
    expect_permissions(m, b, 'A', 'deny-scope')
    expect_permissions(m, fresh, 'B', 'deny-scope')
    expect(m.journal.get('B'), None)
    expect(m.service.issued['B'], 1)
    expect(m.service.revoked_through['B'], 0)
    expect(m.service.counts, {
        'change_dispatch': 1, 'change_effect': 1, 'end_dispatch': 1, 'end_effect': 1,
    })
    rows.append(snapshot(m, 'after', fresh, cross=True))
    return rows


if __name__ == '__main__':
    cases = (
        ('L-01', case_l01),
        ('L-02-after-commit', lambda: case_l02(True)),
        ('L-02-still-unknown', lambda: case_l02(False)),
        ('L-09', case_l09),
        ('L-10', case_l10),
    )
    result = {'scope': 'synthetic model only', 'cases': {}}
    for label, case in cases:
        result['cases'][label] = {'status': 'PASS_MOCK', 'snapshots': case()}
    print(json.dumps(result, indent=2, sort_keys=True))
