# parity-old-supervisor-provider-failures 実行Summary

- Task: parity-old-supervisor-provider-failures
- Worker: slot-3
- Attempt: e0ab190e-713c-45d7-9ca4-fffb943ab050
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:15:42.157Z

## 実行結果

指定された旧 CP と Runner のコミットを読み取り、SUPERVISOR_RESPONSE PROCESS_FAILED の生成経路とローカル依存を確認した。この表示だけでは原因を一意に特定できない。Runner・provider 間の入力と応答は合成データで構成できるが、旧統合テスト全体の DB を合成 IPC 応答だけで置き換えると、旧テストが確認する永続化・認可の検証は再現できない。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree at control-plane 26d9455 and runner 3f928640: 指定コミットの fixture、CI、Runner 実装、関連テストを読み取り専用で確認。試験は依頼どおり実行していない。git は一時キャッシュを書けない警告を出したが、対象の読み取りは成功した。

## Findings

- 報告（未検証）: 【観測】CP の tests/fixtures/request-intake-runner-process.ts:225 は receiveCommandAndSend 呼び出し直前に phase を SUPERVISOR_RESPONSE に設定する。Runner の failure observer に同 fixture の sendFailure が渡され、Runner が code=PROCESS_FAILED の診断行を渡すと、その時点の phase と code が親へ IPC 送信される。親は最初の診断を保持するが、子が正常終了して done を返せば診断をエラーとして返さない。子が異常終了または done 不在の場合にその診断を表示し、親側 delivery callback の例外は DELIVERY として優先される。同 fixture:60-100, 170-180, 225-229。
- 報告（未検証）: 【観測】Runner src/runtime/cli-adapters/local-cli-adapter.ts:566-620, 727-749, 845-873 では、version probe が起動できたが正常終了しない場合、provider process の非ゼロ終了・ENOENT 以外の起動エラー・stdout 上限超過、execute 内の例外などが PROCESS_FAILED になる。通常の ENOENT は NOT_INSTALLED、abort は PROCESS_STOPPED。legacy payload の契約解析例外も PROCESS_FAILED になり得るが、intake context 付きの不正な provider 出力は通常 INVALID_OUTPUT として処理される。同ファイル:314-335, 762-787。診断の詳細 stage は Runner の観測行にあるが fixture の sendFailure は code しか抽出しないため、この表示だけでは失敗箇所を特定できない。
- 報告（未検証）: 【観測】fixture の provider は実際の Codex／Claude CLI ではなく、process.execPath で同じコンパイル済み fixture を --provider として起動する Node 子プロセスである。--version も同 fixture で、authenticationProbe は AUTHENTICATED を返す。Runner は shell を使わず detached process を起動し、stdin に JSON、stdout に provider 形式の合成応答を使う。provider の assertion、JSON 読取、動的 import やファイル I/O の例外は子の非ゼロ終了となり、PROCESS_FAILED の候補となる。stderr は捨てられる。CP fixture:170-172, 232-285、Runner local-cli-adapter.ts:348-435。
- 報告（未検証）: 【観測】v3 context では Runner が OS 一時ディレクトリに private workspace を作り、index.json、request.json、repository ごとの nodes・graph・relations JSONL を書き、provider の cwd をそこにする。fixture は consented root の marker が読めないこと、prompt に root path が含まれないこと、および Runner のコンパイル済み tests/fixtures/request-context-reader.js で snapshot を再構築して元データと一致することを検証する。helper は schema、件数、digest も確認する。欠落した .test-dist helper やアクセス不能な workspace、assertion 不一致は provider の非ゼロ終了につながり得る。Runner src/runtime/cli-adapters/request-context-workspace.ts:34-92、tests/fixtures/request-context-reader.ts:13-45、CP fixture:247-268。
- 報告（未検証）: 【観測】親から Runner 子への環境は AWOP_INTAKE_RUNNER_RUNTIME と NODE_ENV=test に限定される。provider 子には Runner が固定 PATH、NODE_ENV=production、LC_ALL=C を与え、親の環境を継承しない。両段階に実行可能な Node、コンパイル済み CP fixture とその protocol 依存、Runner dist とその依存が必要であり、v3 には Runner .test-dist の helper も必要。CP fixture:54-64, 167-172、Runner local-cli-adapter.ts:133-150, 382-389。
- 報告（未検証）: 【観測】transport は合成 credential を使い、注入済み fetch が delivery と承認済み context を親子 IPC に変換する。合成の登録、binding、root marker、journal が使われ、実 AI アカウントや外部 HTTP 接続はこの fixture 経路には不要。承認の場合は command と整合する context を返す親側 handler が必要。CP fixture:151-219。
- 報告（未検証）: 【観測】旧 CI は Runner 3f9286406fd7cec246f4add53b7a92b2e97e5420 と固定 Protocol 依存を検証し、Runner の npm run build と npm run test:compile を行う。Runner package.json は Node >=24.22.1 <25、npm >=11.9.0 <12 を指定し、Darwin の build:native は swiftc と OS framework を要求する。これは CI の成果物準備条件であり、合成 provider 自体が native bridge を使用する証拠ではない。CP .github/workflows/ci.yml:112-151、.github/actions/setup-request-intake-runner/action.yml、Runner package.json:7-26。
- 報告（未検証）: 【提案】provider 境界の再現では、固定版のコンパイル済み成果物と互換 Protocol をローカルに用意し、valid な合成 delivery・binding・ack・必要な approval context・v3 snapshot を供給できる。実行環境には書込可能な fixture directory と OS 一時領域、Node の子プロセス・IPC が必要。既存 fixture のまま失敗を診断すると、最初の failure が保持されても、その後の delivery や invocations.jsonl 読取の成否により最終表示が変わる点に注意する。
- 報告（未検証）: 【未解決】旧統合テストは実際の CP conversation transport と専用 PostgreSQL を使い、保存・replay・認可失効を確認する。単に合成 ack に置き換える方法は provider 境界の隔離には使えるが、旧統合テスト全体と同等ではない。CP tests/integration/request-intake-conversation.test.ts:675-690, 794-810 と .github/workflows/ci.yml:140-151。実際に観測された個別失敗の stage、子プロセスの終了理由、対象環境で必要なビルド済み成果物の有無は、提示された証拠と静的調査だけでは確定できない。

## Follow-up

- なし
