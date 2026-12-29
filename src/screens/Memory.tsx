import { PageHead } from '../components/Layout';
import { MemoryTree } from '../components/MemoryTree';

export default function MemoryScreen() {
  return (
    <div>
      <PageHead compact eyebrow="2.5 · Память компании · железорудный контур"
        title="Память компании"
        lead="Семантическая и эпизодическая память mine-to-mill: устойчивые факты домена (правила, сущности, факты переделов) и эпизоды (план суток, качество, смены, экскаваторы, блоки, ППР). Клик по узлу — запись с датой, источником и связями; «проиграть рост» показывает, как память накапливалась." />
      <MemoryTree />
    </div>
  );
}
