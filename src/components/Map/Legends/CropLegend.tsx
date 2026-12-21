// 'use client';

// import { useSelector } from 'react-redux';
// import { selectLayerDetails } from '@/redux/slices/rasterSlice';

// const LegendItem = ({ color, label }: { color: string; label: string }) => (
//   <div className="flex items-center gap-2 mt-3 text-xs">
//     <span
//       className="inline-block h-3 w-3 rounded-sm shrink-0"
//       style={{ backgroundColor: color }}
//     ></span>
//     <span>{label}</span>
//   </div>
// );

// const SectionWrapper = ({
//   show,
//   children,
// }: {
//   show: boolean;
//   children: React.ReactNode;
// }) => (show ? <div className="pb-2 text-left">{children}</div> : null);

// const CropLegend = () => {
//   const layerDetails = useSelector(selectLayerDetails);
//   console.log('layerDetails', layerDetails);

//   return (
//     <div className="space-y-4">
//       {/* CROP INTENSITY */}
//       <SectionWrapper show={layerDetails.layer_name === 'CROP INTENSITY'}>
//         <div className="grid grid-cols-2 gap-x-2 -mt-2.5">
//           <LegendItem color="#FFFF00" label="Single Crop" />
//           <LegendItem color="#00FF01" label="Double Crop" />
//           <LegendItem color="#FF00FE" label="Triple Crop" />
//           <LegendItem color="#C0C0C0" label="Other LULC" />
//         </div>
//       </SectionWrapper>

//       {/* CROPLAND */}
//       <SectionWrapper show={layerDetails.layer_name === 'CROP LAND'}>
//         <LegendItem color="#00FF01" label="Cropland" />
//         <LegendItem color="#C0C0C0" label="Non-Cropland" />
//       </SectionWrapper>

//       {/* CROP TYPE, ID 129 / 207 */}
//       {/* <SectionWrapper
//         show={
//           layerDetails.layer_name === 'CROP TYPE' &&
//           [129, 207].includes(layerDetails.id)
//         }
//       >
//         <LegendItem color="#00FF01" label="Irrigated-DC-rice-rice" />
//         <LegendItem color="#A0522C" label="Irrigated-DC-rice-pulses" />
//         <LegendItem color="#01FFFF" label="Irrigated-DC-pulses/maize-maize" />
//         <LegendItem color="#006401" label="Irrigated-sugarcane" />

//         <LegendItem color="#FFFF01" label="Rainfed-DC-cotton-rice" />
//         <LegendItem
//           color="#EE82EF"
//           label="Rainfed-DC-sorghum-chickpea/fallow"
//         />

//         <LegendItem color="#FFC0CB" label="Rainfed-SC-rice-fallow" />
//         <LegendItem color="#C0C0C0" label="Rainfed-SC-pigeonpea/groundnut" />

//         <LegendItem color="#A020EF" label="Rainfed-SC-cotton/groundnut" />
//         <LegendItem color="#A52B2A" label="Rainfed-SC-pulses" />

//         <LegendItem color="#D1B48C" label="Rainfed-groundnut" />
//         <LegendItem color="#FFC0CB" label="Mixed crops" />

//         <LegendItem color="#C0C0C0" label="Other LULC" />
//       </SectionWrapper> */}

//       {/* CROP TYPE, ID 134 */}
//       {/* <SectionWrapper
//         show={
//           layerDetails.layer_name === 'CROP TYPE' && layerDetails.id === 134
//         }
//       >
//         <LegendItem color="#00FF01" label="Irrigated-DC-rice-pulses" />
//         <LegendItem color="#80FF00" label="Irrigated-TC-pulses/rice-rice" />
//         <LegendItem color="#FFFF01" label="Irrigated-DC-maize/potato-wheat" />
//         <LegendItem color="#006401" label="Irrigated-sugarcane" />

//         <LegendItem color="#01FFFF" label="Irrigated-DC-pulses/maize-wheat" />
//         <LegendItem color="#FED700" label="Rainfed-supplemental-DC-cotton" />

//         <LegendItem color="#D1B48C" label="Rainfed-SC_pigeonpea/groundnut" />
//         <LegendItem color="#FEA500" label="Rainfed-SC-cotton/groundnut" />

//         <LegendItem color="#E0697B" label="Rainfed-SC-millet" />
//         <LegendItem
//           color="#A020EF"
//           label="Rainfed-DC-sorghum-chickpea/fallow"
//         />

//         <LegendItem color="#FF00FE" label="Rainfed-SC-pulses" />
//         <LegendItem color="#FFC0CB" label="Rainfed-SC-rice-fallow" />

//         <LegendItem color="#FFFEDF" label="Mixed crops" />
//         <LegendItem color="#C0C0C0" label="Other LULC" />
//       </SectionWrapper> */}

//       {/* CROP TYPE, ID 135 */}
//       {/* <SectionWrapper
//         show={
//           layerDetails.layer_name === 'CROP TYPE' && layerDetails.id === 135
//         }
//       >
//         <LegendItem color="#00FF01" label="Irrigated-DC-rice-rice/pulses" />
//         <LegendItem color="#80FF00" label="Irrigated-TC-pulses/rice-rice" />
//         <LegendItem color="#F6F6DC" label="Irrigated-DC-pulses/maize-maize" />

//         <LegendItem color="#FFFF01" label="Rainfed-supplemental-DC-cotton" />
//         <LegendItem color="#EE82EF" label="Rainfed-SC-pigeonpea/groundnut" />

//         <LegendItem color="#A020EF" label="Rainfed-SC-cotton/groundnut" />
//         <LegendItem color="#E0697B" label="Rainfed-SC-millet" />

//         <LegendItem
//           color="#D1B48C"
//           label="Rainfed-DC-sorghum-chickpea/fallow"
//         />
//         <LegendItem color="#A52B2A" label="Rainfed-SC-pulses" />

//         <LegendItem color="#FFC0CB" label="Rainfed-SC-rice-fallow" />
//         <LegendItem color="#F6F6DC" label="Mixed crops" />

//         <LegendItem color="#C0C0C0" label="Other LULC" />
//       </SectionWrapper> */}

//       <SectionWrapper show={layerDetails.layer_name === 'CROP TYPE'}>
//         <LegendItem color="#00FF01" label="Irrigated-DC-rice-rice" />
//         <LegendItem color="#A0522C" label="Irrigated-DC-rice-pulses" />
//         <LegendItem color="#01FFFF" label="Irrigated-DC-pulses/maize-maize" />
//         <LegendItem color="#006401" label="Irrigated-sugarcane" />

//         <LegendItem color="#FFFF01" label="Rainfed-DC-cotton-rice" />
//         <LegendItem
//           color="#EE82EF"
//           label="Rainfed-DC-sorghum-chickpea/fallow"
//         />

//         <LegendItem color="#FFC0CB" label="Rainfed-SC-rice-fallow" />
//         <LegendItem color="#C0C0C0" label="Rainfed-SC-pigeonpea/groundnut" />

//         <LegendItem color="#A020EF" label="Rainfed-SC-cotton/groundnut" />
//         <LegendItem color="#A52B2A" label="Rainfed-SC-pulses" />

//         <LegendItem color="#D1B48C" label="Rainfed-groundnut" />
//         <LegendItem color="#FFC0CB" label="Mixed crops" />

//         <LegendItem color="#C0C0C0" label="Other LULC" />
//       </SectionWrapper>

//       {/* CROP STRESS */}
//       <SectionWrapper show={layerDetails.layer_name === 'CROP STRESS'}>
//         <div className="grid grid-cols-2 gap-x-6">
//           <LegendItem color="#005F01" label="No crop stress" />
//           <LegendItem color="#FFFF00" label="Mild stress" />
//           <LegendItem color="#FF9F00" label="Moderate stress" />
//           <LegendItem color="#FE0000" label="Severe stress" />
//           <LegendItem color="#009EDF" label="Cropland/cloud" />
//           <LegendItem color="#0000FE" label="Water bodies" />
//           <LegendItem color="#C0C0C0" label="Other LULC" />
//         </div>
//       </SectionWrapper>
//     </div>
//   );
// };

// export default CropLegend;

'use client';

import { useSelector } from 'react-redux';
import { selectLayerDetails } from '@/redux/slices/rasterSlice';

import {
  CROP_INTENSITY,
  CROP_STRESS,
  CROP_TYPE,
} from '@/components/Map/layerDomains';

const LegendItem = ({
  color,
  label,
  isCircle,
}: {
  color: string;
  label: string;
  isCircle?: boolean;
}) => (
  <div className="flex items-center gap-2 mt-3 text-xs">
    <span
      className={`inline-block h-3 w-3 shrink-0 ${
        isCircle ? 'rounded-full' : 'rounded-sm'
      }`}
      style={{ backgroundColor: color }}
    />
    <span>{label}</span>
  </div>
);

const SectionWrapper = ({
  show,
  children,
}: {
  show: boolean;
  children: React.ReactNode;
}) => (show ? <div className="pb-2 text-left">{children}</div> : null);

const CropLegend = () => {
  const layerDetails = useSelector(selectLayerDetails);

  return (
    <div className="space-y-4">
      {/* CROP INTENSITY */}
      <SectionWrapper show={layerDetails.layer_name === 'CROP INTENSITY'}>
        <div className="grid grid-cols-2 gap-x-2 -mt-2.5">
          <LegendItem color={CROP_INTENSITY[0]} label="Single crop" />
          <LegendItem color={CROP_INTENSITY[1]} label="Double crop" />
          <LegendItem color={CROP_INTENSITY[2]} label="Triple crop" />
          <LegendItem color={CROP_INTENSITY[3]} label="Other LULC" />
        </div>
      </SectionWrapper>

      {/* CROP LAND */}

      <SectionWrapper
        show={
          layerDetails.layer_name === 'CROP LAND' ||
          layerDetails.layer_id === 'cropland'
        }
      >
        <div className="grid grid-cols-2 gap-x-2 -mt-2.5">
          <LegendItem color="#00FF01" label="Cropland" isCircle={true} />
          <LegendItem color="#C0C0C0" label="Non-Cropland" isCircle={true} />
        </div>
      </SectionWrapper>

      {/* FLOODED PADDY */}
      <SectionWrapper
        show={
          layerDetails.layer_name === 'FLOODED PADDY' ||
          layerDetails.layer_id === 'fldpaddy'
        }
      >
        <div className="grid grid-cols-2 gap-x-2 -mt-2.5">
          <LegendItem color="#00FF01" label="Paddy" isCircle={true} />
          <LegendItem color="#04018A" label="Floodwater" isCircle={true} />
        </div>
      </SectionWrapper>

      {/* CROP TYPE */}
      <SectionWrapper show={layerDetails.layer_name === 'CROP TYPE'}>
        <div className="grid grid-cols-2 gap-x-2 -mt-2.5">
          <LegendItem color={CROP_TYPE[0]} label="Other LULC" isCircle={true} />
          <LegendItem color={CROP_TYPE[1]} label="Kharif crop" isCircle={true} />
          <LegendItem color={CROP_TYPE[2]} label="Rabi crop" isCircle={true} />
          <LegendItem color={CROP_TYPE[3]} label="Summer crop" isCircle={true} />
          <LegendItem color={CROP_TYPE[4]} label="Double crop" isCircle={true} />
          <LegendItem color={CROP_TYPE[5]} label="Triple crop" isCircle={true} />
          <LegendItem color={CROP_TYPE[6]} label="Rice–Fallow" isCircle={true} />
          <LegendItem color={CROP_TYPE[7]} label="Mixed crops" isCircle={true} />
        </div>
      </SectionWrapper>

      {/* CROP STRESS */}
      <SectionWrapper show={layerDetails.layer_name === 'CROP STRESS'}>
        <div className="grid grid-cols-2 gap-x-6">
          <LegendItem color={CROP_STRESS[3]} label="Severe stress" />
          <LegendItem color={CROP_STRESS[2]} label="Moderate stress" />
          <LegendItem color={CROP_STRESS[1]} label="Mild stress" />
          <LegendItem color={CROP_STRESS[0]} label="No stress" />
          <LegendItem color={CROP_STRESS[4]} label="Cropland" />
          <LegendItem color={CROP_STRESS[5]} label="Water" />
          <LegendItem color={CROP_STRESS[6]} label="Other LULC" />
        </div>
      </SectionWrapper>
    </div>
  );
};

export default CropLegend;
