import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, Globe, Layers, Zap } from 'lucide-react';
import { TrafficCurveEditor } from '@/components/charts/TrafficCurveEditor';
import { MetricCard, PageHeader } from '@/components/common/UIPrimitives';
import { SimulationCommandCenterPanel } from '@/components/simulation/SimulationCommandCenterPanel';
import { useCloudWiseStore } from '@/store/useCloudWiseStore';

export function WorkloadSimulatorPage() {
  const navigate = useNavigate();
  const { workload, setHourlyTrafficValue, setHourlyTrafficCurve } = useCloudWiseStore();

  const [cdnCacheHitPct, setCdnCacheHitPct] = useState(72);
  const [readRatioPct, setReadRatioPct] = useState(78);

  const stats = useMemo(() => {
    const totalRpsHours = workload.hourlyTrafficRps.reduce((a, b) => a + b, 0);
    const dailyRequests = totalRpsHours * 3600;
    const peakOriginRps = Math.round(workload.peakRps * (1 - (cdnCacheHitPct / 100) * 0.45));
    const writePeakRps = Math.round(workload.peakRps * ((100 - readRatioPct) / 100));
    return {
      dailyRequests,
      monthlyRequestsMillions: (dailyRequests * 30) / 1_000_000,
      peakOriginRps,
      writePeakRps,
    };
  }, [workload.hourlyTrafficRps, workload.peakRps, cdnCacheHitPct, readRatioPct]);

  return (
    <div className="space-y-6">
      <PageHeader
        section="MEGHASTRA Simulate · Traffic Lab"
        title="Workload Traffic &amp; Request Mix Simulator"
        description="Stress-test diurnal patterns, promotional surges, edge cache offload, and read/write database pressure before sizing compute instances."
        epistemic="simulated"
        actions={
          <button
            onClick={() => navigate('/platform/simulate/autoscaling')}
            className="cw-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
          >
            Simulate Autoscaling Response <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Simulated Monthly Volume"
          value={`${stats.monthlyRequestsMillions.toFixed(1)}M req`}
          subtext={`${(stats.dailyRequests / 1_000_000).toFixed(2)}M requests / day`}
          icon={<BarChart3 className="w-4 h-4" />}
        />
        <MetricCard
          label="Gross Edge Peak Traffic"
          value={`${workload.peakRps} RPS`}
          subtext={`${workload.concurrentUsers.toLocaleString('en-IN')} peak concurrent users`}
          icon={<Globe className="w-4 h-4" />}
        />
        <MetricCard
          label="Net Origin Compute Peak"
          value={`${stats.peakOriginRps} RPS`}
          subtext={`After ${cdnCacheHitPct}% static CDN cache offload`}
          trend="Origin Load"
          trendTone="positive"
          icon={<Zap className="w-4 h-4" />}
        />
        <MetricCard
          label="Peak Database Write Rate"
          value={`${stats.writePeakRps} tx/s`}
          subtext={`${100 - readRatioPct}% write · ${readRatioPct}% read mix`}
          icon={<Layers className="w-4 h-4" />}
        />
      </div>

      {/* Request Mix & Edge Offload Controls */}
      <div className="cw-card p-5 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div>
          <div className="flex justify-between font-semibold text-[#0A2540] mb-1.5">
            <span>Edge CDN Static &amp; API Cache Hit Ratio</span>
            <span className="font-mono text-[#2459C9]">{cdnCacheHitPct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={95}
            value={cdnCacheHitPct}
            onChange={(e) => setCdnCacheHitPct(Number(e.target.value))}
            className="w-full accent-[#2459C9]"
          />
          <p className="text-[11px] text-[#5C6B80] mt-1">
            Higher CDN offload shields origin compute instances during sudden traffic bursts.
          </p>
        </div>

        <div>
          <div className="flex justify-between font-semibold text-[#0A2540] mb-1.5">
            <span>Read vs Write Query Ratio</span>
            <span className="font-mono text-[#2459C9]">
              {readRatioPct}% Read / {100 - readRatioPct}% Write
            </span>
          </div>
          <input
            type="range"
            min={20}
            max={98}
            value={readRatioPct}
            onChange={(e) => setReadRatioPct(Number(e.target.value))}
            className="w-full accent-[#2459C9]"
          />
          <p className="text-[11px] text-[#5C6B80] mt-1">
            Read-heavy workloads scale horizontally via Redis caching and read replicas; write-heavy loads stress primary IOPS.
          </p>
        </div>
      </div>

      <TrafficCurveEditor
        hourlyRps={workload.hourlyTrafficRps}
        onChangeHour={setHourlyTrafficValue}
        onChangeCurve={setHourlyTrafficCurve}
      />

      <SimulationCommandCenterPanel useOrgAuth={true} />
    </div>
  );
}
