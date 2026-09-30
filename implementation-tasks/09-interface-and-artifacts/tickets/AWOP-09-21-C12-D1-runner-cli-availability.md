# AWOP-09-21-C12-D1: RunnerがCLI利用可否を報告する

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/09-interface-and-artifacts.md` §15.4
- 対応AC：AWOP-09-21-C12の本人RunnerにおけるCLI状態表示
- 親：AWOP-09-21-C12
- 依存：AWOP-09-21-C12-D0、AWOP-09-21-C11
- 所有Repository：`awop-runner`

## 目的

RunnerがCodex CLI／Claude Codeのローカル設定・利用可否を安全に判定し、D0の契約で現在SessionからControl Planeへ報告する。

## Write Scope

- `src/runtime/cli-adapters/`
- `src/runtime/`
- `src/transport/`
- `tests/unit/`
- `tests/integration/`

## 対象

- [x] 対応Adapter・ローカル認証の利用可否をRunnerで判定する
- [x] 未設定、判定不能、再接続時の状態を現在SessionのReportとして送る
- [x] Login情報・API Key・環境変数値・Raw CLI出力・ローカルPathを送信しない

C11の既存Adapter／認証可否判定を再利用する。表示のためにCLIを別途起動したり、新しい定期ProbeやLogin操作を追加したりしない。

## 対象外

- CLIのLogin代行、Project単位のProvider許可、Web表示

## 受け入れ条件

- [x] 設定済み／未設定／判定不能の安全な状態がD0契約に収まる
- [x] 古いSessionのReportを再送せず、秘密値がTransportへ渡らない

## 検証

- [x] Codex CLI／Claude CodeのLocal stubと再接続・失敗・秘密値否定系
- [x] Typecheck、Lint（script未定義のため適用外）、Build、`git diff --check`

## Coordinator Review（readiness）

D0受入後に固定契約を確認する。現在RunnerではC13が作業中で同じ`src/runtime/`を変更するため、並行Dispatchしない。

## Coordinator Review（dispatch）

依存C12-D0／C11はDONE。D0の固定契約はProtocol Group Branch Commit `a215f06`で受入済み。C13 attempt 4はD1受信待ちでRunner Workerを占有しておらず、同時編集を避けられる。既存のC13／C2／C8／C11未Commit差分を保持し、本Ticket固有の変更と検証を分離して進める。既存C11のAdapter／認証可否を再利用し、追加CLI起動・定期Probe・Login操作は増やさない。公開Revision固定は親Gateで行う。

## Coordinator Review（attempt 1）

D0固定Codeへの写像、現Sessionの認証済みReport、再接続と古いSession拒否、秘密情報をPayloadへ載せない処理を確認した。Unit／Integration計9件、C11／C2／C3対象回帰、Typecheck、Test Compile、差分Checkは成功。一方、Service起動と再接続で`reporter.report()`が`adapter.inspect()`を呼び、既存Adapterの`availability()`がCLIの`--version`と認証状態Commandを実行する。表示用の追加CLI起動を禁止したTicketに反するため受入しない。既に判明したローカル状態だけを報告し、未判定は`UNKNOWN`として、報告のためにProcessを起動しない否定Testを加える変更をattempt 2へ返した。

## Coordinator Review（attempt 2）

`readAvailability()`でC11の既知状態を読む方式に改め、表示用の追加CLI起動をなくした。現Session／再接続／秘密値除外の局所10件、対象回帰、Typecheck、Test Compile、Build、差分Checkは成功した。ただしReport呼出しはService起動と再接続時だけで、通常C11実行で初めて判明した`READY`／`NOT_AUTHENTICATED`等が同じSessionへ再送されない。初期`UNKNOWN`のまま本人向け状態が更新されないため、既存C11の状態変化から現Sessionへ安全に再報告する接続と、追加Processなしの遷移Testをattempt 3へ返した。TicketはIN_PROGRESSを維持する。

## Coordinator Review（attempt 3・受入）

C11の通常会話完了後に既知CLI状態を現Sessionへ再報告する接続を確認した。初期UNKNOWNからAVAILABLEへの遷移、同一状態の重複抑止、再接続、旧Sessionの破棄、追加CLI Probeなし、秘密値・Raw出力・Path非送信をUnit／局所Integration 11件で検証。Typecheck、Test Compile、Build、Unit全体450件（448成功、2 skip）、対象回帰、`git diff --check`が成功した。RunnerにLint scriptはない。ネストした局所IntegrationはCIの収集glob対象外だが、Workerが明示実行して成功しており、親の最終Gateでは収集範囲を確認する。対象・受入条件・局所検証を満たした。
