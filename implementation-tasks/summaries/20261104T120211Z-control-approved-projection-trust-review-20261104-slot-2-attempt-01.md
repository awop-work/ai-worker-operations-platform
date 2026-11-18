# control-approved-projection-trust-review-20261104 実行Summary

- Task: control-approved-projection-trust-review-20261104
- Worker: slot-2
- Attempt: 076b0e62-e19f-44bc-97b0-40f4f7a74412
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T12:02:11.743Z

## 実行結果

確認した production 構成では、Approved Projection の outcome への変更による公開呼び出しの失敗分類の回帰は見つからなかった。注入ポートの契約と故障時の挙動は変わるが、公開クライアントがそのポートを指定できる証拠はない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/request/request-api.ts src/control-server/persistence/approved-public-projection.ts: Request API: 155545add70f12bdfdf2e3732576ce128184cc6b622c09d74c2cbf884a304361; projection: 24c201a5c2b728b99fc5d98fcccbe026cfa1370ec41272f2928c816f751c2745。Coordinator の型検査報告に記載された hash と一致。
- Coordinator report: npm run typecheck:control-plane-tests: 指定 Summary は終了コード 0 を報告している。同 Summary は関連 unit test 40 件、ESLint、差分検査の成功も別の作業報告に記録されたとしている。本レビューではテストや型検査を実行していない。実 DB 検証は延期。
- Read-only source search, git diff and git show HEAD: 指定範囲内で production 構成、現行と HEAD の失敗変換、既存 fake test、および指定要件と Summary を確認。

## Findings

- 報告（未検証）: 観測: src 内の createRequestApi の production 呼び出しは src/control-server/request/request-production-composition.ts:612 の一箇所。そこでは projection を注入せず、src/control-server/request/request-api.ts:522-523 が createApprovedPublicProjection(client) を使う。src/auth/server-production-runtime.ts:983 の標準構成も requestApi を渡さない。構成コードは requestApi 全体を差し替え可能で、createRequestApi 自体は projection を注入可能だが、HTTP クライアントがこれらを指定する経路は確認されない。
- 報告（未検証）: 観測: 有効な ProjectContext を Request API が検証した後、正しく構築された標準 projection は INPUT_INVALID を返さない。request-api.ts:281-287,589-592,680-684 は requireProjectContext で検証した同じ値を唯一のデータプロパティを持つ新しいオブジェクトに入れる。src/control-server/persistence/approved-public-projection.ts:161-194,344-346 の INPUT_INVALID はその入力形状か同じ requireProjectContext の検証失敗だけから生じる。project-context.ts:105-131 は発行済み context を凍結し、識別で検証する。
- 報告（未検証）: 観測: 現行の INPUT_INVALID は REQUEST_API_INPUT_INVALID、他の宣言済み失敗 outcome は REQUEST_API_INVARIANT_VIOLATION に変換される（request-api.ts:591-593,683-685）。HEAD は projection の正規エラーについて同じ分類を行っていた（HEAD の request-api.ts:412-416）。HTTP 一覧では前者が 400、後者が 503（src/app/api/projects/[projectId]/requests/route-serialization.ts:121-142,861-876）。一覧は認証・Project viewer 認可後に呼び出される（route-implementation.ts:613-650）。
- 報告（未検証）: 観測: 注入 fake が INPUT_INVALID を返すと、有効な context でも Request API は入力エラーを生成する。未知 outcome は invariant、null はプロパティ参照時の例外、OK の不正 records は一覧でそのまま返され得る。HTTP 一覧 serializer は構造を検査するが、注入結果の承認の実在は証明しない。これは信頼された実装を差し替えた場合の挙動であり、HEAD でも注入ポートの成功配列は信頼されていた。公開クライアントによる偽装や本変更固有の公開回帰を示す証拠はない。
- 報告（未検証）: 観測: 注入ポートが投げた未認識例外は現行 mapReadError が再送出する（request-api.ts:425-432）。旧 projection code を付けた偽装 Error の再送出と、宣言済み outcome の変換は tests/unit/awop-03-07-approved-public-projection.test.ts:260-306 に既存 fake test がある。HEAD は旧 projection error の正規インスタンスを変換していたため、差し替え実装の例外契約は変更される。現行の標準 projection は DB や承認 reader の例外を STORE_UNAVAILABLE に変換する（approved-public-projection.ts:391-397,432-439,488-493）。
- 報告（未検証）: 観測: 指定要件の requirements/03-request-contract.md:128-140 は承認前の Request の閲覧範囲と承認後の Project 共有を定める。今回のコード差分と注入 port の信頼前提だけから、その要件違反を新規の指摘として確定する根拠はない。

## Follow-up

- 実 DB を使う必須 integration gate は、別途許可された検証工程で実施する。
- 必要なら注入ポートを信頼済みの内部依存として契約に明記し、不正な fake outcome と詳細経路の期待挙動を追加検証する。これは公開回帰の確定を意味しない。
