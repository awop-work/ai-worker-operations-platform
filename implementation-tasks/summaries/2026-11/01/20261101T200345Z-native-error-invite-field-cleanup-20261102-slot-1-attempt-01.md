# native-error-invite-field-cleanup-20261102 実行Summary

- Task: native-error-invite-field-cleanup-20261102
- Worker: slot-1
- Attempt: 099d71f3-ac2a-471c-8c2c-44a5239310e7
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:03:45.630Z

## 実行結果

status、version、timestamp の検証エラーを直接の native Error に変更しました。入力用 validator の field は、repository が任意の捕捉例外から field を読み取る既存動作を維持するため残しました。既存テストと他の差分は保持しました。

## 変更Path

- src/control-server/invite/invite-contract.ts

## 検証

- shasum -a 256 src/control-server/invite/invite-contract.ts src/control-server/persistence/invite-repository.ts: 変更前の両ファイルが指定された SHA256 と一致。
- npx --no-install eslint src/control-server/invite/invite-contract.ts: 成功。
- git diff --check: 成功。

## Findings

- 報告（未検証）: Repository の parseContract は既存の repository error を再送出し、それ以外の例外の field を転送する。field のない予期しない例外は汎用の invalid input になるため、この処理は変更していない。
- 報告（未検証）: status と version の repository 呼び出しは永続データの検証であり、例外は invariant failure に変換される。timestamp とこれらの他の呼び出し先も例外の field を消費しない。

## Follow-up

- 指定どおり、grouped typecheck、unit test、isolated DB test は coordinator で実行してください。
