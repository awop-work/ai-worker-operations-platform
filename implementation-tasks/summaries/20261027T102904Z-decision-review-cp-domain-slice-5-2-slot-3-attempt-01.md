# decision-review-cp-domain-slice-5-2 実行Summary

- Task: decision-review-cp-domain-slice-5-2
- Worker: slot-3
- Attempt: aae5c800-089e-42a7-8162-aa0efff95b6b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T10:29:04.274Z

## 実行結果

指定された8件を読み取り専用で確認し、すべてのソースハッシュが指定値と一致した。4件は現状維持、4件は条件の意味単位での整理を推奨する。

## 変更Path

- なし

## 検証

- shasum -a 256 <対象の5ファイル>: 全ファイルが指定されたSHA-256と一致。テスト、ビルド、DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/request/request-plan-control.ts","line":2409,"currentSha256":"fcaafae518ed9191a07bff0e79e07ded2368c77d99f06f0774f96846c7e4cbf6","decision":"KEEP","reasoning":"観察: intake rejectionの3通りを既存の公開エラーコードに局所的に対応付け、必要なvalidation診断をcauseへ付けて送出する。後続のstore競合は別にstaleへ変換される。判定: 小さく閉じたエラー変換であり、ネストだけを理由に分割しても判断所有者や変更範囲は改善しない。認可・入力・staleの対応とcauseの扱いを維持する。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/request/request-state.ts","line":66,"currentSha256":"437837176b4d0d23a81b250fcabb0127949502e7afa86bc93f12b3fb2964c4eb","decision":"KEEP","reasoning":"観察: エラーファミリー内で入力エラーのfield付きメッセージ、遷移拒否、既定メッセージを選ぶ局所的な3分岐。状態遷移自体は別の遷移表と評価関数が所有する。判定: メッセージ選択は一つの責務にまとまり、抽出による実質的な利点は確認できない。field付き入力エラーの優先順位を維持する。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/request/supervisor/requester-runner-supervisor-admission.ts","line":290,"currentSha256":"678c796860fc7cb74f8f3e191a16a9036c4296f03dbedf27f339e7a64140475c","decision":"KEEP","reasoning":"観察: 型、長さ、前後および内部の空白、制御文字はすべて単一のローカル識別子の形式を検証し、同じ入力エラーへ収束する。dispatchと認可スナップショットの各識別子で同じ関数が使われる。判定: 同質の形式検査であり、項数だけを理由に分割しない。型検査後の短絡評価と現在の許容文字集合を維持する。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/request/supervisor/requester-runner-supervisor-admission.ts","line":497,"currentSha256":"678c796860fc7cb74f8f3e191a16a9036c4296f03dbedf27f339e7a64140475c","decision":"FIX","reasoning":"観察: 1つの式にRequestの所属・本人、Runnerの識別・所有者、Project Bindingの所属・Runnerを混在させている。この判定は初回のauthorizeSnapshotと結果受理時のreauthorizeCommandで共有される。提案: この共有所有者の中でRequest、Runner、Bindingの一致という意味単位を連続した短絡guardとして表す。各主体の識別条件を変更するときに他主体の比較へ埋もれる負担を減らす。全比較とAUTHORIZATION_DENIED、比較順・property読み取り順、先行するrestore generation判定、後続のbindingとrunner状態判定を維持する。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/runner-transport/remote-cancel-transport.ts","line":50,"currentSha256":"458f894a810fcb84c682b02817486481a26668a5b5bcce8f3435e7e55c9be611","decision":"KEEP","reasoning":"観察: stale、invalid、unavailableの3エラーに固定メッセージを対応付けるだけで、Cancel状態や副作用を決定しない。判定: 同じエラーファミリー内の小さな閉じた表示選択であり、構文だけの整理は不要。codeとメッセージの対応を維持する。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/runner-transport/remote-cancel-transport.ts","line":115,"currentSha256":"458f894a810fcb84c682b02817486481a26668a5b5bcce8f3435e7e55c9be611","decision":"FIX","reasoning":"観察: binding不在とhandoffの5つの識別一致、Runner bindingの必須値、dispatch attemptの必須値が同一guardに混在する。後続ではaction別の対象情報を検証してcommandを構築する。提案: commandFor内でbindingの存在・handoffとの一致、Runner bindingの必須性、dispatch attemptの必須性を順番に分け、各不変条件を読み取れるようにする。全失敗を同じUNAVAILABLEにし、現在の短絡順とproperty読み取り順、action別検証、claim後の処理順を維持する。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/runner-transport/runner-availability.ts","line":112,"currentSha256":"1470b30602fcccc9e84e5ce2303274cbe0db643d4cbdbdb6323448fb6f18e71e","decision":"FIX","reasoning":"観察: repositoryの有効状態、project runner bindingの状態、repository runner grantの状態とProject・Repository・Runner・認可者の一致が同じ403 guardにある。存在しないrepositoryまたはgrantは直前に404となる。提案: verifySetupScope内でrepository状態、runner binding状態、grant状態とscope一致を順次表し、異なる認可根拠の変更を追いやすくする。既存の404／403優先順位、各比較と短絡・property読み取り順、lockとtransactionを維持する。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/runner-transport/runner-availability.ts","line":122,"currentSha256":"1470b30602fcccc9e84e5ce2303274cbe0db643d4cbdbdb6323448fb6f18e71e","decision":"FIX","reasoning":"観察: current restore generationの存在・一致、sessionの存在・Runnerとgenerationの一致、接続状態、heartbeatの古さと未来時刻が一式の409 guardにある。提案: verifySession内でgeneration、session identity、接続状態、heartbeat freshnessを連続した意味単位に分ける。復旧世代と接続鮮度の変更が互いに埋もれないようにする。全条件、409、BigInt変換と日時境界、短絡・property読み取り順、lockとtransactionを維持する。"}

## Follow-up

- なし
