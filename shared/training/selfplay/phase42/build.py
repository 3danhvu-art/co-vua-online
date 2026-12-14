"""Compile the isolated lab, never patch the checkout or the browser worker."""
from pathlib import Path
from shutil import copytree
from subprocess import run
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]


def build(name, destination):
    with TemporaryDirectory() as tmp:
        shared = Path(tmp) / 'shared'
        copytree(ROOT / 'shared/src', shared / 'src')
        for src in [*HERE.glob('*.ts'), HERE.parent / 'kits.ts', HERE.parent / 'games.ts', HERE.parent / 'metrics.ts']:
            path = shared / src.relative_to(ROOT / 'shared')
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(src.read_bytes())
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
