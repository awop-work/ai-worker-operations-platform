# control-invite-input-errors-batch-20261105 実行Summary

- Task: control-invite-input-errors-batch-20261105
- Worker: slot-1
- Attempt: 35877ef0-8820-4e94-bd57-6888af84394b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T18:33:53.309Z

## 実行結果

Invite の tokenHash と expectedVersion を型付き検証結果へ移行し、直接の Repository、lifecycle、acceptance、テスト利用箇所を更新しました。入力条件、エラー変換、永続データの invariant failure、評価順序を維持しています。

## 変更Path

- src/control-server/invite/invite-contract.ts
- src/control-server/invite/invite-lifecycle-input.ts
- src/control-server/invite/invite-acceptance-input.ts
- src/control-server/invite/invite-acceptance-mapping.ts
- src/control-server/invite/invite-acceptance.ts
- src/control-server/persistence/invite-repository.ts
- tests/unit/invite-lifecycle.test.ts
- tests/unit/invite-repository.test.ts

## 検証

- npx --no-install tsc -p [local path omitted] 最終変更後に成功。対象8テストと依存コードを型検査・コンパイルしました。
- node dist/import-alias-tool/scripts/quality/rewrite-import-aliases.js --root-dir . --out-dir [local path omitted] && JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test [local path omitted] [local path omitted] [local path omitted] [local path omitted] [local path omitted] [local path omitted] [local path omitted] [local path omitted] 成功。85件成功、失敗0、skip 0。
- npx --no-install eslint src/control-server/invite src/control-server/persistence/invite-repository.ts src/control-server/confirmation-code 'src/app/api/projects/[projectId]/invites' tests/unit/invite-repository.test.ts tests/unit/invite-lifecycle.test.ts tests/unit/invite-acceptance.test.ts tests/unit/confirmation-code-repository.test.ts tests/unit/confirmation-code-lifecycle.test.ts tests/unit/confirmation-code-verification-port.test.ts tests/invites tests/project-invites && git diff --check: 成功。
- npm run typecheck:control-plane-tests: 実行中に中断。最終状態は対象を絞った TypeScript コンパイルで検証しました。

## Findings

- 報告（未検証）: Repository には結果をエラーへ変換する parseInputOutcome と parsePersistedOutcome、および予期しない例外の field を転送する parseContract が残っています。
- 報告（未検証）: InviteRepositoryError の domain Error family は残っています。プロジェクト全体の Error 整理が完了したわけではありません。
- 報告（未検証）: 同名の route-input ローカル parser は別実装であり、変更していません。実 DB、実環境での競合、ブラウザーは未検証です。

## Follow-up

- 最終 grouped verification で実 DB、競合、ブラウザーを検証してください。
