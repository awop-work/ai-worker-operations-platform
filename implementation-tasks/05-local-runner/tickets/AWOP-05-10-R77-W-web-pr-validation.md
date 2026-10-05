# AWOP-05-10-R77-W: Web未公開修正のPR検証

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：975a3faafe581e8a4404a2d62f481eb1c2705152
- Integration target：origin/develop
- 優先度：P1
- 見積もり：0.2人日
- 対応要件：親R77、AWOP-05-10-R76-W
- 依存：AWOP-05-10-R76-W（DONE）、CPのcreatedAt/optional answeredQuestions固定契約

## 目的

回答済み質問を会話に残すWeb修正の最終checkを完了し、固定CP契約に沿うSourceをPRへ引渡す。

## Write Scope

- `src/app/request-contract-approval-api.ts`
- `src/app/request-contract-approval-logic.ts`
- `src/app/request-contract-approval.tsx`
- `tests/request-contract-approval.test.ts`
- `tests/request-contract-approval/scope.integration.test.ts`
- `dist/retained-source-pr-validation/`（sanitized検証handoff）

## 受け入れ条件

- [x] 5採用fileの最終Snapshotでnpm run check成功。回答済み質問、ID重複拒否、選択/再回答防止、失効時のstate消去、会話順序を保持する。
- [x] R74認証・R75project-maps等を巻き戻さない。generated next-env.d.ts/AGENTS.mdを製品変更へ混ぜず、チェックで生成された差分を報告する。
- [x] 成功済み局所43件は保持、全体test/build結果と必要な否定系、未確認native Browser/実APIを区別する。sanitized結果・最終Source checksumをhandoff。

## Gateと制約

all Workers IDLE、dirty5fileはR76採用Source、origin/develop更新なし、他Repoと非重複。他Scopeの失敗は最小pathを報告。新機能/ライブラリ・別Repo・DB・実AI・普通checkout・Session・Commit/Pushには触れない。rootのR76恒久handoffを入力とし、削除済みSourceコピーを使わない。

## 最終受入Evidence

Coordinatorが5変更path・R76 checksum・入力検証/回答済み表示/再回答拒否を確認。npm run check: 64成功、失敗0、skip0、lint/typecheck/本番build成功。恒久handoffは acceptance-artifacts/retained-source-pr-r77/web/。PR https://github.com/awop-work/awop-web/pull/40、Head 1f0c3c3e7cba1075967c46debb9dc1a595dcf162、base develop。Control Planeを先に反映。実ブラウザと公開APIは未確認。
