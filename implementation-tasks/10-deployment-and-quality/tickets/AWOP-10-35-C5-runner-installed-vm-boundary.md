# AWOP-10-35-C5: Installed VM境界の所有者整理

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：AWOP-10-35の元計画3-C、`requirements/05-local-runner.md` 8.2／8.4
- 対応AC：該当なし（利用者依頼）
- 依存：なし。C1の局所CI受入後の現在Runner Sourceを保持する。

## 目的

Installed HostのVM capability発行・照合・子Process観測・停止確認を一つの所有者へまとめ、無関係な登録・会話・Transport構成を追わずに安全条件を確認できる状態にする。

## Write Scope

所有Repositoryは `runner`。

- `src/runtime/installed-vm-task-boundary.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `tests/unit/awop-05-11-c2-production-host.test.ts`

## 対象

- [x] InstalledTestOnlyVmTaskBoundary型、唯一のprivate WeakSet、Process親子観測、stop capabilityと3つのboundary factoryを同じModuleへ移す。
- [x] 既存Hostからの公開型・2つの公開factoryのimport経路をre-exportで保持し、Hostはprivateだった構成factoryだけを新Moduleから直接利用する。
- [x] 未発行capability拒否と既存公開入口の同一性を、既存Testが十分に保証していなければ公開境界から確認する。

## 対象外

Mainの起動順序・Lifetime・再接続、Finalizerの既知潜在バグ修正、Git操作、Native Swift、配布・署名・公証、Protocol、依存・lockfile、既存CI変更の再編集。

## 受け入れ条件

- [x] capability発行・照合と停止観測は唯一のprivate状態を共有する。未発行・複製したcapabilityではTask境界が有効にならない。旧公開型・factory経路とfunction identityを保持し、Hostへの逆Importを作らない。
- [x] 元の関数本体、判定・error priority・副作用の回数／順序、観測不能時の恒久停止、観測済み子PID保持、30秒期限、空環境、egress拒否・resource／slot／credential／Project／generation条件を保持する。呼出位置やStartup／shutdownは変更しない。
- [x] 型検査、Testコンパイル、entrypoint・production-host・R10 OS境界／Hostの対象UnitとR10 ingress Integration、差分確認が成功する。必須局所境界がskipされた場合は完了扱いにしない。実Guest・署名済み配布の未実行を明示する。
- [x] 独立レビューで所有者・公開互換性・挙動同値性を確認し、他者のNode更新・C1 CI変更を保持する。不要になった旧定義・Importを除去し、薄い中継Moduleや新しいState Machineを増やさない。

## 検証

- [x] `npm run typecheck`、`npm run test:compile`、`git diff --check`。
- [x] コンパイル済みのentrypoint、production-host、R10 OS-boundary／Host Unitと `awop-05-11-c6-r10-vm-task-boundary` Integrationを明示実行する。Native Unitが必要とする既存macOS toolchainは利用し、実Guest用の承認flagは有効にしない。
- [x] 原本との関数本体と公開exportの比較、現在Source・既存差分の帰属、対象Testのfail／skipを記録する。同じ成功済み全体Suite・配布Buildは反復しない。

## 実装メモ

[既存調査](../../summaries/2026-10/22/20261022T152834Z-lifecycle-refactor-design-20261022-slot-1-attempt-01.md)は静的観察であり、元計画との対応が未確認だったためpartialと報告されている。今回元計画3-Cと要件を直接照合し、VM境界だけを具体的な成果として割り当てる。調査中のFinalizer wiring／復旧の潜在バグは、この純粋な抽出で変更しない。3-C全体や親の最終統合をこの子の完了へ読み替えない。

2026-10-23: 対象30 Test・型検査・Testコンパイル・diff check、元コードの厳密比較と独立レビューを確認し、Jevの4条件評価後に正式受入。[受入記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C5/20261023T044400Z-coordinator-acceptance.md)を参照。実Guest・正式配布と3-C全体の整理は親へ残す。
