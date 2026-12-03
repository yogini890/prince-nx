import React from 'react';import {Outlet,useLocation} from 'react-router-dom';
import Header from '../components/Header';import Footer from '../components/Footer';import StationeryAnimationStrip from '../components/StationeryAnimations';
import SaleMarquee from '../components/SaleMarquee';
import WhyChooseUs from '../components/WhyChooseUs';
export default function CustomerLayout(){const{pathname}=useLocation();return <><Header/>{pathname!=='/'&&<StationeryAnimationStrip/>}<Outlet/>{pathname==='/'&&<><WhyChooseUs/><SaleMarquee/></>}<Footer/></>}
