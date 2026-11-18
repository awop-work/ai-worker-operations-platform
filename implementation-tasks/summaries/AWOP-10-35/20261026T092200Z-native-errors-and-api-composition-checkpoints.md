# AWOP-10-35 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／保存成果物と残作業の照合
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-10-26T09:22:00Z

## 実行結果

利用者の「ブラウザ検証などは最後にまとめる」という指示を反映した。コード修正中は対象を絞った型検査・公開テストを行い、Browser、Production Build、広範なIntegration、実DB、Native配布境界の確認は、修正が揃った時点にまとめる。準備済みのBrowser用成果物は保存し、Browserは起動していない。

リファクタリング全体は未完了。以前の進捗率は概算であり、完了率を実測した値ではない。以下の局所成果と、残る実装・最終検証・共通基盤の正式受入を区別する。

## 変更Path

- control-plane: Analysis Error 13種類の既存Ownerと利用側、計40ファイル。ネイティブErrorを生成する通常のFactoryと発行元判定へ移行。
- web: Human Gate APIとMap入力Parser、既存公開テスト、計5ファイル。
- runner: Installed構成選択、ShellのHTTP Session選択、CLI Adapterの未読State、既存公開テスト、計6ファイル。

## 検証

- Analysis: 修正前後の同じ44ルートをstrict・`noEmitOnError: true`でコンパイルし、診断0件。Coordinatorは元40ファイル、修正前401入力・修正後403入力、設定9件、実行依存112件、各195 raw／196実行用生成物、結果Logの対応を照合し、実入力を保存した。対象17 Suiteは102件から118件となり、失敗・skipとも0件。185件のネイティブErrorメタデータ比較は一致した。DBルートは型検査のみで、DB実行成功とはしていない。
- Analysisの非対象文比較は、Constructor／Factory参照を正規化した704文と既存18テストファイルの保持を記録したもの。Importを除外する比較であり、ファイル全体がバイト単位で同一という主張ではない。共有Error Helperは変更していない。
- Web: Coordinatorは元5ファイル、各190コンパイル入力、設定・Compiler・依存176件、各17生成物と保存結果を照合した。元の2つのSourceに追加回帰テストを適用すると40件中38成功・2失敗、修正後は40件すべて成功、skip 0件。失敗したのは、別Gateの応答の受理と、不正な成功HTTP応答のエラー分類。元の3テストファイルの全行を保持した。対象Lintと差分検査は成功。Browser／Buildの結果ではない。
- Runner: 報告ではstrictコンパイルの376入力・180生成物、対象21ファイルの138テスト中135成功・3失敗、skip 0件。追加8ケースは成功。失敗は既存CLI Bridgeの2ケースと親ケースで、Unix Socket待受の`EPERM`による。Coordinatorは3つのSource差分を確認した。生成物・全入力の独立照合と、最後の権限制限のない検証は残る。

## Findings

- Webは返却Gateと要求Gateを照合し、元のGate先行検証順を維持した。不正な成功HTTP応答は`INVALID_RESPONSE`を保持し、既存のDomain Error同一性とHTTP Statusの扱いは維持した。Mapは既存Owner内のParserへ統合し、到達しないAliasと中間コピーを削除した。Descriptor参照順・回数、nullable textの事前検証、Progress・選択照合順を既存・追加テストで確認した。
- RunnerはInstalledのHost／Factory／Components／無効を非公開Unionにまとめた。HTTPの明示`null`とCoordinatorのnullish fallbackは別の契約として維持した。Adapterでは、読まれていない`stopRequested`の宣言・初期値2件・代入2件だけを除去した。実際の停止処理は保持した。
- 残るクラス模倣の調査では、Control Planeに通常のState所有者87個と、テスト用State所有者113個が確認された。Error以外にも整理が必要であり、クラス構文が0件であることだけを完了根拠にしていない。GenericとGetterを持つQueueは個別の扱いが必要である。
- 通常形のError 144種類・既存139 Ownerについて、定義案と実際の利用側を調べ、361個の変更候補を版付きで記録した。これは候補全ファイルを変更する指示ではない。着手前に私用資料の場所が子タスクへ渡っていない不備が判明したため、Source変更0件で停止した。Coordinatorが実パスを提示し、全候補の版と資料を再確認した改訂契約で再開した。元の停止報告と評価履歴は保持した。特殊なメタデータを持つ別の10 Errorは、この通常形の一括置換に混ぜていない。
- Publicationの追加調査では、先行結果の送信中に新Executionが追い越すという従来の仮説は、実際のHost待機とLease解放順では成立しなかった。Operationだけを変えExecutionを維持する仮説も、受領・再開・Replayの生成規則から実運用の経路を確認できなかった。これらを根拠とした修正は加えていない。
- 別途、RunnerのWAITING通知にControl Planeの回答処理が必要とするDecision情報が含まれない問題を確認した。同じ送信形式が今回の変更前にも存在する。既に受理された通知のID・Digest・Replayを無断で変えられないため、既存通知の復旧方針を含む別の未解決事項として保持する。今回の構造整理の成果や修正済みの不具合として数えない。

## Follow-up

- 通常形Error 144種類の実装と利用側移行を進め、その後に特殊Error、残る通常のState所有者、テスト用のコンストラクタ模倣を整理する。
- 既に成功した同じ入力の局所テストを繰り返さず、最後に必要な横断検証をまとめる。準備済みのWeb Browser確認、RunnerのSocket制限に阻まれたケース、必須の実DB・認証・競合・Native境界を未確認のまま完了扱いにしない。
- Jevによる条件別受入は一部保留。低い評価をSource不具合の断定として扱わず、観察事実と区別している。Commit・Push・公開・Deployは行っていない。
