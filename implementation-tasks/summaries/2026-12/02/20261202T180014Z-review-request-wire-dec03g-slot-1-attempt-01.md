# review-request-wire-dec03g 実行Summary

- Task: review-request-wire-dec03g
- Worker: slot-1
- Attempt: 01c8595b-2fe3-4c94-b98f-71db9521403a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T18:00:14.997Z

## 実行結果

指定された比較資料とシリアライザーを照合した。既存比較は実際の公開応答について広い一致を示す一方、全公開シリアライザーの全呼出元と異常入力を網羅した証拠にはならない。旧版・Rust版の呼出元の一部は指定された読取範囲外のため追跡できなかった。

## 変更Path

- なし

## 検証

- git show 26d9455 および 81a55d6 の指定ファイルと指定比較資料の読取: 読取完了。git は一時キャッシュを作成できない警告を出したが、指定ファイルの内容は取得できた。DB接続、テスト実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 観測事実: route-serialization.ts:237 の serializeRequestRecord は依頼の識別子、版、状態、日時、取下げ情報を出力する。project-request-lifecycle.md の同一保存行を使った80組では一覧・詳細・会話・計画の本文が一致した。ただし同資料の取下げ済み本人詳細では旧200、Rust 404であり、この経路は一致していない。作成要求の同一キー再送では両版とも取下げ済み依頼を返した。これらは記載された状態と入口に限る。
- 報告（未検証）: 観測事実: route-serialization.ts:453 の serializeRequesterContractVersion は本人向け契約版を検査し、contentDigestとscopeDigestの形式および契約とリポジトリのID集合を照合する。route-serialization.ts:314 は公開契約から項目を選択し、Rust request_contract.rs:217 の public_value も repositoryAssessments を除く。project-request-lifecycle.md の80組では第1〜3版の草稿、承認待ち、承認後、および第2版承認後に未承認第3版を追加した状態を比較し、後者の本人詳細は第2版を返した。異常なdigest、ID集合、repositoryAssessmentsを含む具体的な応答比較は提示資料から確定できない。
- 報告（未検証）: 観測事実: route-serialization.ts:728、735 の単体・配列の承認済み公開projectionは request、contractVersion、approval、evidence を構築し、同ファイル:651–725 で相互の識別子と参照を検査する。project-request-lifecycle.md の80組および392組の閲覧比較は、承認版の公開一覧と権限別の本文を比較し、取下げ詳細の2組を除き一致した。evidenceが非空の場合や不正な参照・個別項目の境界を網羅したとは資料から確認できない。
- 報告（未検証）: 観測事実: route-serialization.ts:810、832 の会話単体・配列は projectId を出力せず sequence を文字列化する。Rust request_conversation_read.rs:49–53、568–622 の会話GETは同じ項目を生成し、履歴を並べ直して再採番する。request-history-reads.md は同一保存データ129条件について本文全体、HTTP、Cache-Controlの一致を記録し、質問種別、順序、応答状態、文字数境界などを含む。単体シリアライザーの任意の不正オブジェクトや会話POSTの全応答はこの比較からは確定しない。
- 報告（未検証）: 観測事実: route-serialization.ts:81–145、861–876 はJSON、no-store、各エラーコードとHTTP状態への変換を提供する。request-history-reads.md の129条件および project-request-lifecycle.md の392組は、対象GETの本文・HTTP・キャッシュ指定を比較しているが、全エラー分岐と全呼出元を証明しない。
- 報告（未検証）: 観測事実: Rust request_plan_read.rs:212–248 は承認済み契約、承認、evidenceを読み、計画と canReviewPlan を返す。同ファイル:204–207、251–285 は計画とタスクの公開項目を組み立てる。project-request-lifecycle.md の80組は承認前の計画404と承認後の計画200を含むが、比較資料だけでは全計画・タスク形状や割当と権限の組合せを確定できない。
- 報告（未検証）: 未解決: 指定読取範囲には旧ルートの実際の全呼出元およびRustの依頼一覧・詳細・作成・更新側の実装が含まれない。このため各公開シリアライザーを呼出元別に完全に対応付けること、未比較の出力を網羅的に列挙することはできない。

## Follow-up

- 旧26d9455の route-serialization.ts の製品呼出元と、Rust 81a55d6の対応する一覧・詳細・作成・更新の実装を読取範囲に追加する。
- 非空evidence、repositoryAssessments、digest・ID集合の不整合、各エラー分岐、計画のタスクと割当を含む既存比較資料があれば提示する。
