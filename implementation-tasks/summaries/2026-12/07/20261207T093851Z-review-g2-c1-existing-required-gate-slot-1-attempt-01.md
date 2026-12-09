# review-g2-c1-existing-required-gate 実行Summary

- Task: review-g2-c1-existing-required-gate
- Worker: slot-1
- Attempt: bd0c1fc0-1bce-41dc-b658-1711a1a8bd02
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T09:38:51.184Z

## 実行結果

旧合成 C1 の移行先は、PR で実行される rust_contract の既存 PostgreSQL ジョブが適切。Runner の固定入力、署名無し bundle、Runner 子テストの実行確認を追加し、合成テスト専用の新しい awop_demo DB を用意する必要がある。確認済みの固定 Demo 受入を CI で再要求する必要はない。

## 変更Path

- なし

## 検証

- 指定された CI、アクション、Rust テスト、正式 Ticket のローカル読取と各 repository の git rev-parse HEAD: 完了。テスト実行、ファイル変更、外部接続は行っていない。以下の版は各ローカル checkout の HEAD を示し、作業ツリーがその commit と一致することまでは確認していない。

## Findings

- 報告（未検証）: 確認事実: Control Plane HEAD 3dc0c73554354d78095da29ef63d72f339b6bad8 の .github/workflows/ci.yml:3-5,18-27,29-32 では PR と手動実行に rust_contract が走り、check は always() でその結果を成功と検証する。:83-112 で同ジョブに隔離 PostgreSQL と移行済み DB があり、:233-236,267-288 の PR 専用 critical_database_gates は check 後に旧 TypeScript 合成 C1 を実行する。したがって Rust 合成試験を rust_contract の失敗に結び付ければ、check に結果が伝播する。
- 報告（未検証）: 確認事実: 同 workflow :304-330 の Runner 固定取得は workflow_dispatch 専用 request_intake_database_gate の内部で、PR の rust_contract には引き継がれない。setup-request-intake-runner/action.yml:18-50,53-71 は 40 桁 SHA、checkout の HEAD と Protocol pin を検証し、Node 版の Runner を build・compile するが、Rust 子テスト実行ファイルや analyzer bundle は提供しない。現行の手動入力 SHA 3f9286406fd7cec246f4add53b7a92b2e97e5420 は存在するが、それがこの Rust 子テストを含む適切な版であることは指定範囲の証拠から確定できない。
- 報告（未検証）: 確認事実: initial_analysis_demo_http.rs:79-87,97-116,123-131,323-347 は fixed_demo と synthetic_demo を双方 ignored とし、後者も新規の絶対 fixture directory、所有者一致・空の移行済み loopback DB /awop_demo、Runner 子テスト実行ファイル、Runner App Contents bundle を要求する。synthetic_demo は :330-331,458-510 で合成 Git source を作り、固定 Demo checkout は不要。既存 workflow :108-112 の awop_demo は別の project_creation_http に使用されるため、その後にそのまま再利用できるとは限らず、専用の新規 DB が必要。
- 報告（未検証）: 確認事実: Runner HEAD 1699715a3367d5f2b5e7314d115b98911a1da718 の .github/workflows/ci.yml:16-30,93-98,137-151 は macOS ARM64 で Rust build と署名無し distribution の作成・検証例を示す。Control Plane の runs-on は self-hosted のみで macOS や ARM64 を保証していない。setup-database-integration/action.yml:21-29 は macOS ホストを想定し、:53-78 は同ジョブに PostgreSQL 16 と URL を提供する。よって同じジョブ・DB サービスを利用するには、実行ホストが必要な macOS・アーキテクチャ、Node、Rust、Docker を満たすことを保証し、bundle と子テストを同じジョブ内で準備する必要がある。
- 報告（未検証）: 確認事実: Runner の initial_analysis_demo_test.rs:91-100,113-118,133-134,149-162,219-237 は ignored 子テストとして claim を実解析し、Draft と Result を返す。Control Plane 側は子プロセス終了コードのみを確認する（initial_analysis_demo_http.rs:333-349）。名前フィルタに一致する子テストが 0 件でも成功終了し得るため、提案として対象テストの存在と実行件数を検証し、0 件を失敗させる。Runner の CI が通常の cargo test を行うだけでは ignored 子テストは実行されない。
- 報告（未検証）: 提案: PR ジョブで、対象 probe を含むことを確認した Runner のフル commit SHA を固定し、Protocol を含む依存を固定・検証する。署名無し distribution の App Contents とコンパイル済み Rust test harness を準備し、AWOP_FIXED_DEMO_BUNDLE、AWOP_FIXED_DEMO_RUNNER、AWOP_FIXED_DEMO_FIXTURE、AWOP_DEMO_TEST_DATABASE_URL を設定して synthetic_demo のみを明示実行する。依存準備後に DB を作り、移行済み空 DB と新規 fixture を使って失敗を rust_contract に伝播させる。既存 45 分の timeout に収まるかは実測が必要。
- 報告（未検証）: 確認事実: spec HEAD 1b4d7967a89e55a57ed8a07c58ef19822430d8a9 の AWOP-11-02-C1-local-demo-initial-analysis.md:35-44,52-60 は固定 Demo のローカル受入済みと、合成回帰が固定 Demo の受入 Evidence の代わりにならないことを記録する。CI の移行対象は合成回帰であり、固定 Demo の再取得・再受入は要求しない。

## Follow-up

- Runner の採用固定 commit が対象 Rust probe と bundle 作成手順を含むこと、使用する self-hosted host の macOS・アーキテクチャと必要ツール、実行時間を実装時に確認する。
- 子テストが実際に 1 件実行されたことと、合成 C1 が PR の check 失敗に伝播することを、実装後の CI で検証する。
