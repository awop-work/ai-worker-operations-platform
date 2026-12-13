# web-pr66-runner-order-check 実行Summary

- Task: web-pr66-runner-order-check
- Worker: slot-1
- Attempt: 90d8f690-9fb3-412d-9eb1-3db699af6306
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-13T15:18:20.479Z

## 実行結果

PR #66 の指摘4904722618を e5cbe3533d6b3a4f82e532b3cf02635778358e51 で再現しました。再表示GETがv3の場合、応答の到着順にかかわらず古いPAUSE成功応答v2が表示と次の操作に採用されます。対照のv1は両順序とも期待どおりでした。検証のみ実施し、修正していません。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 開始時・終了時ともに e5cbe3533d6b3a4f82e532b3cf02635778358e51。
- git status --short --untracked-files=all: 開始時・終了時ともに出力なし。作業ツリーはクリーン。
- git diff --check: 開始時・終了時ともに成功。
- cmp: 一時領域の製品TSX、状態表示ヘルパー、既存render-loader、render-react-shim、既存テスト937–1011行が原本と一致。
- node node_modules/typescript/bin/tsc -p tsconfig.test.json --outDir run --noEmitOnError: 成功。一時領域の検証用TypeScriptと既存描画ヘルパーを型検査。製品TSXは既存loaderでtranspileModuleにより実行。
- node node_modules/typescript/bin/tsc -p tsconfig.test.json --noEmit: 成功。TypeScript 6.0.3を使用。必要な依存はローカルキャッシュとlockfileのSHA-512一致を確認して一時領域に展開。
- node --test run/tests/current-user/order.test.js: 既存のメニュー開閉ケース10件すべて成功。追加検証ケースを組み込む前に実行。
- node --test --test-name-pattern='reopen GET v' run/tests/current-user/order.test.js: 4件中2件成功、2件失敗、終了コード1。v3の両順序で期待値との差異を再現。v1の両順序は成功。

## Findings

- 報告（未検証）: 同一Runnerの初期状態をv1（ENABLED／PAUSED／NOT_READY）とし、PAUSE(expectedVersion=1)の処理中に閉じて再表示。実際のRunnerAvailabilityControlを既存React描画環境で動かし、両応答完了直後と4,999ms後に観測しました。全ケースでGETは初回と再表示の2回のみで、次のpoll前に次ボタンをクリックしてAPI引数を記録しました。
- 報告（未検証）: GET v3先着 → PAUSE v2後着。期待は「接続・実行準備を確認中」、有効な「一時停止」、PAUSE(expectedVersion=3)。実測はGET直後に確認中と表示されましたが、両応答完了後は「手動で一時停止中」、有効な「再開」、RESUME(expectedVersion=2)でした。
- 報告（未検証）: PAUSE v2先着 → GET v3後着。期待は「接続・実行準備を確認中」、有効な「一時停止」、PAUSE(expectedVersion=3)。実測は「手動で一時停止中」、有効な「再開」、RESUME(expectedVersion=2)でした。
- 報告（未検証）: GET v1先着 → PAUSE v2後着。期待・実測ともに「手動で一時停止中」、有効な「再開」、RESUME(expectedVersion=2)でした。
- 報告（未検証）: PAUSE v2先着 → GET v1後着。期待・実測ともに「手動で一時停止中」、有効な「再開」、RESUME(expectedVersion=2)でした。
- 報告（未検証）: 別端末のRESUME後に相当するv3はENABLED／PAUSED／NOT_READYとし、利用可能の誤表示はありませんでした。RunnerAvailabilityControl.tsx の218–219行で更新成功時に再表示GETをキャンセルし、版を比較せず更新結果を適用する挙動と実測が一致します。
- 報告（未検証）: 実ブラウザ、実API、実DB、次回poll後の復旧、製品全体の型検査・ビルドは対象外で未確認です。外部接続、共有キャッシュの変更、リポジトリ変更はありません。
- 報告（未検証）: 検証後の一時ディレクトリ削除は承認要求の失敗で拒否されました。削除を迂回せず、一時コピーと検証生成物はリポジトリ外に残っています。

## Follow-up

- なし
