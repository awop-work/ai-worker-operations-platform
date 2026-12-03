# Generic Analyzerのまとめた検証

- Task: AWOP-08-02
- Worker: Coordinator
- Outcome: 検証成功。正式受入は未了。
- Execution Repository: control-plane
- Updated At: 2026-11-07T12:18:39Z

現在の対象Sourceを一時領域にコンパイルし、import aliasを解決したうえで、単体15件とlocal Git Integration 10件をまとめて実行した。失敗・skipはいずれも0件。限定型検査、対象Lint、`git diff --check`も成功した。Git操作はテスト自身の一時Repositoryに限定した。

検証前後のコンパイル対象Sourceのfingerprintは変わらず、SHA-256は`a363e5b66f5f7ac4c83b264ef8fd7f78af2d7c86049d49b45e63472c3a07b828`。同じ検証手順を再利用できるよう、TypeScriptの検証コードを共通基盤に保持し、型検査も行った。検証コードのSHA-256は`4d278f1e00a274e229d47d5da72c54735c30e3c4168f11098266e2fda75b2dd3`。
