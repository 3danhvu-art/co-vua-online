"""Compile the isolated lab, never patch the checkout or the browser worker."""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
# This patch models the provisional rules from 4.2. It must never be applied
# to the released v2 card engine, which already includes different rules.
LAB_BASE = '502cf17d7298a52f42527dcdc3e8338a26c5b083'


def build(name, destination):
    with TemporaryDirectory() as tmp:
        shared = Path(tmp) / 'shared'
        archive = run(['git', 'archive', LAB_BASE, 'shared/src', 'shared/training/selfplay/phase42',
                       'shared/training/selfplay/kits.ts', 'shared/training/selfplay/games.ts',
                       'shared/training/selfplay/metrics.ts'], cwd=ROOT, check=True, capture_output=True)
        run(['tar', '-xf', '-'], cwd=tmp, input=archive.stdout, check=True)
        run(['git', 'apply', '--unidiff-zero', HERE / 'lab.patch'], cwd=shared / 'src', check=True)
        if name == 'check':
            (Path(tmp) / 'node_modules').symlink_to(ROOT / 'node_modules', target_is_directory=True)
            run([ROOT / 'node_modules/.bin/tsc', '--ignoreConfig', '--target', 'es2022',
                 '--module', 'esnext', '--moduleResolution', 'bundler', '--types', 'node',
                 '--strict', '--skipLibCheck', '--noEmit',
                 *(shared / 'training/selfplay/phase42').glob('*.ts')], cwd=tmp, check=True)
        run([ROOT / 'node_modules/.bin/esbuild', shared / 'training/selfplay/phase42' / (name + '.ts'),
             '--bundle', '--platform=node', '--outfile=' + str(destination)], check=True)


if __name__ == '__main__':
    import sys
    build(sys.argv[1], sys.argv[2])
