# control-transport-outcomes-review-20261104 実行Summary

- Task: control-transport-outcomes-review-20261104
- Worker: slot-1
- Attempt: 8de2a15b-37ba-4934-ac81-972b3f7d0a25
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T17:54:20.638Z

## 実行結果

読み取り専用で両ルート、直接関連するテスト、Protocol の結果 API、要件、両調査報告を照合した。コード上は認証前の入力検証、既知エラーの応答、処理順序が維持されている。一方、新 API を含む固定 Protocol 依存でのビルドとテストが確認できず、統合可能性の判断は未完了。

## 変更Path

- なし

## 検証

- 指定範囲のソース、HEAD 差分、テスト、要件、調査報告の読み取り: 実施。Control Plane HEAD は 033f0e0089d495ad2168a0c0b6e4bc529a412bf8、Protocol HEAD は b552ec4bff78573ee9376e7b67ea06720378d3e0。両リポジトリの対象ファイルには未コミット差分がある。HEAD を作業直前のスナップショットとは扱っていない。
- テスト・型検査: 契約により実行していない。Worker 報告では通常の対象単体テストは未実行、型検査は中断されている。合成チェックの成功は報告上の結果であり、独立には再現していない。
- shasum -a 256: messages/route.ts: 606f49abb348fc3490c47bca36b8c7873730e5c8834ed7de829ae69a2e71b7da; commands/claim/route.ts: af0fc273217541cad8795aa1f5f96f85ccaf57994310e2b08e105db1db4ad590; runner-transport/task-transport.ts: 2808cd2d20c7ffeff9e5a672828cf21a3ff1176d367e9ae789edcecfae01ea7d; 対象 unit test: 124829e8fe74766f98b5a96c4f81fe7ddb35aa9981d4c78c6b29fe0412c78a55; Protocol runner-api/task-transport.ts: ddc0b1abd67727921144b4733e54b71b602ebf8b32de982d98d13420f284f9af; requirements/05-local-runner.md: 07b93d4ae058761ec6cb7b361bf7b4a7da7a0d8834291ee783976554b49b65f
- shasum -a 256 調査報告: Protocol 境界調査: cbd88675b7c34c62d976cdc0ea9f5dd8702484ddaa7b6ff6e8122a3eafca1828; Control Plane 作業報告: 6f4af514f69ddfe294339e8bfc4f50777b6ebf7f7f5b8365defc3c395e2cef9a

## Findings

- 報告（未検証）: P1・統合上の不足: 両ルートは新しい validateTaskTransportClaimRequestResult／validateTaskTransportIngressMessageResult を import するが、確認した Protocol HEAD の runner-api/task-transport.ts には両 export がなく、現在の Protocol 作業ツリーにのみ存在する。Worker 報告もインストール済みパッケージには新 API がないとしている。実際の固定依存・配布物は指定範囲外のため独立確認していないが、その依存に API がなければ型検査またはモジュール読み込みが失敗する。新 API を含む固定 Protocol 依存と公開 entrypoint を統合し、通常の解決経路で検証する必要がある。根拠: src/app/api/runner/v1/commands/claim/route.ts:1、src/app/api/runner/v1/messages/route.ts:1、Protocol runner-api/task-transport.ts:637 と :678、および Control Plane 作業報告。
- 報告（未検証）: 観測: 両ルートは JSON 読込、Protocol 検証、依存取得、Bearer 認証、transport 処理の順序を保つ。不正 JSON と明示的 invalid は 400、認証失敗は 401、stale は 409、messages の ingress rejection は 409、未分類例外は 503、成功は claim 200／messages 204。Protocol の CLI availability parser は結果 API の局所 catch の外で呼ばれるため、不正な該当 payload の例外は従来の調査結果どおり 503 に伝播する。根拠: 両 route.ts:39-77、Protocol runner-api/task-transport.ts:626-634 と :677-683。
- 報告（未検証）: 観測: tests/unit/awop-05-11-c1-task-transport.test.ts:711-768 は両ルートの不正入力、認証前拒否、CLI availability の 503、Bearer 不正を検査し、:812-980 は認証・stale・既知コード・未分類エラー・成功を検査する。ただし依存はスタブであり、実際の固定 Protocol パッケージ、実認証、DB 更新までの失効・stale 防止を証明しない。requirements/05-local-runner.md:48 と :143 の失効・旧更新拒否については、実 DB を含む統合証拠が必要。
- 報告（未検証）: 観測: Control Plane HEAD は route の catch 全体で TaskTransportContractError を 400 に分類していたが、現在は検証結果の invalid のみを直接 400 にする。したがって、旧型の契約例外が認証や transport など後段から route まで直接伝播する場合の分類は変わる。指定範囲で確認した通常の task transport は自身の parser 例外を局所変換しており、実運用でその差が発生する経路は確認できなかった。これは確定した運用上の退行ではなく、後段依存の移行時に確認すべき互換性の限界である。
- 報告（未検証）: 観測: runner-transport/task-transport.ts などには対象ルート以外にも大きな未コミット差分があり、HEAD との差だけでは今回の作業と既存編集を区別できない。例えば production composition の artifactIngress オプション削除が見えるが、作業直前の状態や利用側は指定範囲から確定できないため、本レビューでは今回の移行による退行と断定していない。

## Follow-up

- 新 API を公開する固定 Protocol 依存を含む統合スナップショットで、対象単体テストと型検査を実行する。
- 実認証・専用テスト DB を使い、失効済み Runner、古い session／restore generation、stale Result が更新に至らないことと、必須 integration・CI gate を確認する。
- requirements/05-local-runner.md の SHA-256 は検証出力の正しい値 07b93d4ae058761ec6cb7b361bf7b4a7da7a0d8834291ee783976554b49b65f を再確認する。
