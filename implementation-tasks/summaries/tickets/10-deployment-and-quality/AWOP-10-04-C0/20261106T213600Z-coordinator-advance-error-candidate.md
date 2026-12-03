# 復旧世代の進行Error整理候補

- Worker: Coordinator
- Attempt: 隔離環境での候補確認
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-06T21:36:00Z

## 実行結果

復旧世代の進行にだけ使う独自Error生成・判定と中継を、固定メッセージの組み込みErrorに置き換える候補を作成した。別のGeneration FenceのError分類は維持する。Control Planeの実Repositoryには未反映。

## 変更Path

- 候補: `src/control-server/persistence/generation-fence.ts` と対応する `tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts`、`tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts`。
- 実Repository: なし。

## 検証

- 変更前のunit 13件、候補のunit 14件: 成功。追加した不正入力の確認は変更前に失敗し、候補で成功した。
- 変更前後の成功、入力拒否、読取・更新・作成失敗など13パターンについて、戻り値または失敗メッセージ、入力の読取順、DB操作の呼出し順を比較し一致した。DBは模擬であり実際のrollback検証ではない。
- 候補の製品・テスト型検査と対象Lint: 成功。候補差分は現行Repositoryに適用可能と確認した。
- 実DBのrollbackケースは専用ローカルDBへ接続を試みたが、設定済み接続情報の認証に失敗し、未検証。DBと認証設定は変更していない。

## Findings

- 対象Errorの生成・識別関数はproductionでは同一モジュール内のみで使用され、上位の復旧処理は失敗を汎用エラーに変換する。内部Errorのname・code・オブジェクト同一性は意図的に維持しない。
- テストを直接起動する際は既存のパス別名解決を有効にする必要があった。設定後、変更前のunit群が成功した。

## Follow-up

- 専用テストDBの認証を復旧し、rollbackテストを実施する。候補の実Repository反映と正式受入は未了。
