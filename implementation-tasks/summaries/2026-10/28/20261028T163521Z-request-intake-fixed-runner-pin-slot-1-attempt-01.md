# request-intake-fixed-runner-pin 実行Summary

- Task: request-intake-fixed-runner-pin
- Worker: slot-1
- Attempt: 278b388e-9ca5-4925-8775-686517c3f33b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-28T16:35:21.619Z

## 実行結果

Request intake gate の Runner と Protocol の固定値を更新しました。登録時のファイル内容から指定された2箇所だけが変更されたことを確認しました。

## 変更Path

- .github/workflows/ci.yml
- .github/actions/setup-request-intake-runner/action.yml

## 検証

- Ruby YAML parsing and bash -n for both files: 成功。両ファイルの YAML と各 run ブロックのシェル構文を確認。actionlint は環境にありません。
- git diff --check -- .github/workflows/ci.yml .github/actions/setup-request-intake-runner/action.yml: 成功。
- 登録時 SHA-256 との復元比較: 成功。各ファイルで指定のピン以外に変更がないことを確認。
- git show 7ca261cbe1279c317f675046edb637a188f043cc:package.json: ローカル Git オブジェクトの manifest が Protocol 4d3c33f1676cbf0bb2d41d49f6e22bc3c9585c7f を指定することを確認。
- 固定 Provider の診断テスト: 契約に記載された既観測結果では選択した2テストがそれぞれ成功。本作業では再実行していません。

## Findings

- 報告（未検証）: 完全な request intake gate は実行していません。選択した2テストの診断成功は完全な gate の成功を意味しません。
- 報告（未検証）: 差分比較コマンドの初回実行は検証スクリプトの名前誤りで失敗し、修正後に成功しました。

## Follow-up

- Coordinator による完全な request intake gate の実行。
